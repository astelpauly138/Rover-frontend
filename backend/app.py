from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client, Client
from dotenv import load_dotenv
import os

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)


# ---------------------------------------------------------------------------
# Homepage stats
# ---------------------------------------------------------------------------

@app.get("/api/stats")
def get_stats():
    """Return counts: products, manufacturers, categories."""
    products = supabase.table("products").select("id", count="exact").execute()
    manufacturers = supabase.table("manufacturers").select("id", count="exact").execute()
    categories = supabase.table("categories").select("id", count="exact").execute()

    return {
        "product_count": products.count,
        "vendor_count": manufacturers.count,
        "category_count": categories.count,
    }


# ---------------------------------------------------------------------------
# Categories (names only — for homepage tags)
# ---------------------------------------------------------------------------

@app.get("/api/categories")
def get_categories():
    """Return distinct category names with their IDs."""
    result = (
        supabase.table("categories")
        .select("id, name")
        .order("name", desc=False)
        .execute()
    )
    return result.data


# ---------------------------------------------------------------------------
# Manufacturers with product counts (query base tables, not analytics views)
# ---------------------------------------------------------------------------

@app.get("/api/manufacturers")
def get_manufacturers():
    """Return manufacturers that have products, with their product counts."""
    # Get all manufacturers
    mfrs = (
        supabase.table("manufacturers")
        .select("id, name")
        .order("name", desc=False)
        .execute()
    )

    # Get all products (just manufacturer_id for counting)
    products = (
        supabase.table("products")
        .select("manufacturer_id")
        .execute()
    )

    # Count products per manufacturer
    counts: dict[str, int] = {}
    for p in products.data:
        mid = p["manufacturer_id"]
        counts[mid] = counts.get(mid, 0) + 1

    # Return only manufacturers that have products
    result = []
    for m in mfrs.data:
        count = counts.get(m["id"], 0)
        if count > 0:
            result.append({
                "id": m["id"],
                "name": m["name"],
                "product_count": count,
            })

    return result


# ---------------------------------------------------------------------------
# Categories with product counts (query base tables, not analytics views)
# ---------------------------------------------------------------------------

@app.get("/api/categories-with-counts")
def get_categories_with_counts():
    """Return categories that have products, with their product counts."""
    # Get all categories
    cats = (
        supabase.table("categories")
        .select("id, name")
        .order("name", desc=False)
        .execute()
    )

    # Get all products (just category_id for counting)
    products = (
        supabase.table("products")
        .select("category_id")
        .execute()
    )

    # Count products per category
    counts: dict[str, int] = {}
    for p in products.data:
        cid = p["category_id"]
        counts[cid] = counts.get(cid, 0) + 1

    # Return only categories that have products
    result = []
    for c in cats.data:
        count = counts.get(c["id"], 0)
        if count > 0:
            result.append({
                "id": c["id"],
                "name": c["name"],
                "product_count": count,
            })

    return result


# ---------------------------------------------------------------------------
# Products by manufacturer
# ---------------------------------------------------------------------------

@app.get("/api/manufacturers/{manufacturer_id}/products")
def get_products_by_manufacturer(manufacturer_id: str):
    """Return products for a given manufacturer."""
    result = (
        supabase.table("products")
        .select("id, manufacturer_part_number, name, description")
        .eq("manufacturer_id", manufacturer_id)
        .order("name", desc=False)
        .execute()
    )
    return result.data


# ---------------------------------------------------------------------------
# Products by category
# ---------------------------------------------------------------------------

@app.get("/api/categories/{category_id}/products")
def get_products_by_category(category_id: str):
    """Return products for a given category."""
    result = (
        supabase.table("products")
        .select("id, manufacturer_part_number, name, description")
        .eq("category_id", category_id)
        .order("name", desc=False)
        .execute()
    )
    return result.data


# ---------------------------------------------------------------------------
# All products
# ---------------------------------------------------------------------------

@app.get("/api/products")
def get_all_products():
    """Return all products (part number, name, description)."""
    result = (
        supabase.table("products")
        .select("id, manufacturer_part_number, name, description")
        .order("name", desc=False)
        .execute()
    )
    return result.data


# ---------------------------------------------------------------------------
# Single product detail (specifications)
# ---------------------------------------------------------------------------

@app.get("/api/products/{product_id}")
def get_product(product_id: str):
    """Return full product details including specifications."""
    result = (
        supabase.table("products")
        .select("id, name, manufacturer_part_number, manufacturer_id, category_id, description, specifications")
        .eq("id", product_id)
        .single()
        .execute()
    )
    return result.data


# ---------------------------------------------------------------------------
# Search products (autocomplete)
# ---------------------------------------------------------------------------

@app.get("/api/search")
def search_products(q: str = Query(..., min_length=2)):
    """Search products by part number or name. Returns top 8 matches."""
    # ilike = case-insensitive LIKE
    result = (
        supabase.table("products")
        .select("id, manufacturer_part_number, name, manufacturer_id")
        .or_(f"manufacturer_part_number.ilike.%{q}%,name.ilike.%{q}%")
        .limit(8)
        .execute()
    )
    return result.data


# ---------------------------------------------------------------------------
# Chat history — sessions list for a user
# ---------------------------------------------------------------------------

@app.get("/api/chat/sessions/{user_id}")
def get_chat_sessions(user_id: str):
    """Return distinct sessions for a user, newest first.

    Each item: { session_id, title, last_at }. The chatbot stores the title
    on the first user message of a session, so we MAX(title) per session.
    """
    result = (
        supabase.table("chat_messages")
        .select("session_id, title, created_at")
        .eq("user_id", user_id)
        .order("created_at", desc=False)
        .limit(2000)
        .execute()
    )

    sessions: dict[str, dict] = {}
    for row in result.data:
        sid = row["session_id"]
        if sid not in sessions:
            sessions[sid] = {
                "session_id": sid,
                "title": row.get("title"),
                "last_at": row["created_at"],
            }
        else:
            if row.get("title") and not sessions[sid]["title"]:
                sessions[sid]["title"] = row["title"]
            sessions[sid]["last_at"] = row["created_at"]

    return sorted(sessions.values(), key=lambda s: s["last_at"], reverse=True)


# ---------------------------------------------------------------------------
# Chat history — messages of a specific session
# ---------------------------------------------------------------------------

@app.get("/api/chat/sessions/{user_id}/{session_id}")
def get_chat_session_messages(user_id: str, session_id: str):
    """Return all messages for the given (user, session), oldest first.

    User + assistant rows from the same turn are inserted in one transaction
    and therefore share `created_at`. We add `id` (bigserial) as a tiebreaker
    so the user message always appears before the assistant reply.
    """
    result = (
        supabase.table("chat_messages")
        .select("id, role, content, created_at")
        .eq("user_id", user_id)
        .eq("session_id", session_id)
        .order("created_at", desc=False)
        .order("id", desc=False)
        .execute()
    )
    return result.data
