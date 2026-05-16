-- Migration: performance indexes, public-read RLS, aggregation RPCs.
-- This is the *delta* over what's already in production. Safe to re-run —
-- every statement uses IF NOT EXISTS / OR REPLACE / drop-policy-if-exists.
--
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run.

-- =============================================================================
-- 1. Extension required by trigram indexes + search RPC
-- =============================================================================

create extension if not exists pg_trgm;

-- =============================================================================
-- 2. Indexes — make catalog list, search, and chat history fast
-- =============================================================================

-- Trigram indexes power case-insensitive substring search (ILIKE '%term%')
-- without sequential scans.
create index if not exists products_name_trgm_idx
  on public.products using gin (name gin_trgm_ops);
create index if not exists products_part_number_trgm_idx
  on public.products using gin (manufacturer_part_number gin_trgm_ops);
create index if not exists products_description_trgm_idx
  on public.products using gin (description gin_trgm_ops);

-- Composite indexes match the chat history queries' ORDER BY exactly.
create index if not exists chat_messages_user_created_idx
  on public.chat_messages (user_id, created_at desc);
create index if not exists chat_messages_user_session_idx
  on public.chat_messages (user_id, session_id, created_at, id);

-- =============================================================================
-- 3. Public-read RLS — lets the FastAPI backend use the anon key
-- =============================================================================

-- Drop the old "Authenticated read" policies if they exist (cleanup of the
-- previous schema's naming) — no-op when missing.
drop policy if exists "Authenticated read vendors"       on public.manufacturers;
drop policy if exists "Authenticated read manufacturers" on public.manufacturers;
drop policy if exists "Authenticated read categories"    on public.categories;
drop policy if exists "Authenticated read products"      on public.products;
drop policy if exists "Authenticated read news"          on public.news;

drop policy if exists "Public read manufacturers" on public.manufacturers;
drop policy if exists "Public read categories"    on public.categories;
drop policy if exists "Public read products"      on public.products;
drop policy if exists "Public read news"          on public.news;

create policy "Public read manufacturers" on public.manufacturers for select using (true);
create policy "Public read categories"    on public.categories    for select using (true);
create policy "Public read products"      on public.products      for select using (true);
create policy "Public read news"          on public.news          for select using (true);

-- =============================================================================
-- 4. updated_at trigger on products (the column exists in prod; the trigger
--    keeping it fresh on UPDATE doesn't yet)
-- =============================================================================

drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at
  before update on public.products
  for each row execute function public.touch_updated_at();

-- =============================================================================
-- 5. RPCs — replace Python-side aggregation in the FastAPI backend
-- =============================================================================

-- /api/stats — three counts in one round-trip.
create or replace function public.get_homepage_stats()
returns json
language sql
stable
as $$
  select json_build_object(
    'product_count',  (select count(*) from public.products),
    'vendor_count',   (select count(*) from public.manufacturers),
    'category_count', (select count(*) from public.categories)
  );
$$;

-- /api/manufacturers — manufacturers with product counts (only those with >0).
create or replace function public.get_manufacturers_with_counts()
returns table (id uuid, name text, product_count bigint)
language sql
stable
as $$
  select m.id, m.name, count(p.id) as product_count
  from public.manufacturers m
  join public.products p on p.manufacturer_id = m.id
  group by m.id, m.name
  order by m.name;
$$;

-- /api/categories-with-counts — same but for categories.
create or replace function public.get_categories_with_counts()
returns table (id uuid, name text, product_count bigint)
language sql
stable
as $$
  select c.id, c.name, count(p.id) as product_count
  from public.categories c
  join public.products p on p.category_id = c.id
  group by c.id, c.name
  order by c.name;
$$;

-- Chat sessions list — one row per session, newest first, with title.
create or replace function public.get_chat_sessions(p_user_id uuid)
returns table (session_id text, title text, last_at timestamptz)
language sql
stable
as $$
  select
    session_id,
    (array_agg(title) filter (where title is not null))[1] as title,
    max(created_at) as last_at
  from public.chat_messages
  where user_id = p_user_id
  group by session_id
  order by max(created_at) desc;
$$;

-- Edge-function catalog overview — single round-trip instead of three.
create or replace function public.get_catalog_overview()
returns json
language sql
stable
as $$
  select json_build_object(
    'product_count', (select count(*) from public.products),
    'manufacturers', (select coalesce(json_agg(json_build_object('id', id, 'name', name) order by name), '[]'::json)
                      from public.manufacturers),
    'categories',    (select coalesce(json_agg(json_build_object('id', id, 'name', name) order by sort_order), '[]'::json)
                      from public.categories)
  );
$$;

-- Trigram-indexed product search. Used by /api/search (autocomplete) and the
-- RAG backend's chat retrieval step.
create or replace function public.search_products_trgm(p_query text, p_limit int default 8)
returns table (
  id uuid,
  manufacturer_part_number text,
  name text,
  manufacturer_id uuid,
  category_id uuid,
  description text,
  lifecycle text,
  price numeric,
  currency text,
  in_stock boolean,
  similarity real
)
language sql
stable
as $$
  select
    p.id,
    p.manufacturer_part_number,
    p.name,
    p.manufacturer_id,
    p.category_id,
    p.description,
    p.lifecycle,
    p.price,
    p.currency,
    p.in_stock,
    greatest(
      similarity(p.name, p_query),
      similarity(p.manufacturer_part_number, p_query),
      similarity(coalesce(p.description, ''), p_query)
    ) as similarity
  from public.products p, (select '%' || p_query || '%' as pat) q
  where
    p.name ilike q.pat
    or p.manufacturer_part_number ilike q.pat
    or coalesce(p.description, '') ilike q.pat
  order by similarity desc, p.name asc
  limit p_limit;
$$;
