// Supabase Edge Function: chat-with-rover
//
// Streams an OpenRouter LLM response back to the client as Server-Sent Events,
// after verifying the caller's Supabase JWT and enforcing per-plan token quotas.
//
// Deploy:
//   supabase secrets set OPENROUTER_API_KEY=sk-or-v1-...
//   supabase secrets set ROVER_MODEL=openai/gpt-4o-mini   (optional)
//   supabase functions deploy chat-with-rover --no-verify-jwt
//
// We pass --no-verify-jwt because we need control over the streaming response;
// JWT validation happens manually below.

import { createClient } from '@supabase/supabase-js';

// ---------- Config ----------------------------------------------------------

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_API_KEY = Deno.env.get('OPENROUTER_API_KEY') ?? '';
// Default to a free-tier OpenRouter model. Override via the ROVER_MODEL secret.
// Recommended free options:
//   google/gemini-2.0-flash-exp:free          (1M context, fast — good default)
//   meta-llama/llama-3.3-70b-instruct:free    (128k context, strongest reasoning)
//   qwen/qwen-2.5-72b-instruct:free           (128k context, technical)
const ROVER_MODEL = Deno.env.get('ROVER_MODEL') ?? 'google/gemini-2.0-flash-exp:free';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

const PLAN_LIMITS: Record<string, number> = {
  free: 10_000,
  premium: 100_000,
};

// CORS — locked down to the request origin so credentials work cleanly.
function corsHeaders(req: Request): HeadersInit {
  const origin = req.headers.get('origin') ?? '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

// ---------- Types -----------------------------------------------------------

type ChatRole = 'system' | 'user' | 'assistant';

interface ChatMessage {
  role: ChatRole;
  content: string;
}

interface TechSpec {
  label: string;
  value: string;
}

interface ProductContext {
  name: string;
  partNumber: string;
  vendor?: string;
  category?: string;
  description?: string;
  specs?: TechSpec[];
  lifecycle?: string;
  price?: number;
  priceCurrency?: string;
  inStock?: boolean;
}

interface RetrofitContext {
  oldPart: { partNumber: string; name: string; manufacturer?: string };
  newPart: { partNumber: string; name: string; manufacturer?: string };
}

interface RequestBody {
  messages: { role: 'user' | 'assistant'; content: string }[];
  context: {
    kind: 'product' | 'retrofit' | 'general';
    product?: ProductContext;
    retrofit?: RetrofitContext;
  };
}

// ---------- Prompt building -------------------------------------------------

const BASE_SYSTEM = `You are Rover, an AI assistant for industrial automation engineers.
Your knowledge base is the Rover IQ product catalog (vendors, categories, parts) provided to you on every turn.

Rules:
- Stay focused on industrial automation. If asked something off-topic, briefly redirect.
- Ground your answers in the catalog matches and active context provided below. Do NOT fabricate part numbers, prices, or specs.
- If something isn't in the data, say so plainly and suggest a follow-up search.
- Be terse — answers appear in a side panel. Use short paragraphs and bullet lists.
- Cite part numbers exactly as written. Use SI units.
- When recommending a product, prefer items marked "active" lifecycle over end-of-life or discontinued.`;

// =============================================================================
// Catalog retrieval — pulls relevant rows from Supabase into the system prompt
// =============================================================================

interface CatalogOverview {
  productCount: number;
  vendors: { id: string; name: string }[];
  categories: { id: string; name: string }[];
}

interface CatalogMatch {
  id: string;
  name: string;
  part_number: string;
  vendor_id: string;
  category_id: string;
  description: string | null;
  lifecycle: string;
  price: number | null;
  price_currency: string | null;
  in_stock: boolean;
}

// Module-level cache — Deno keeps the function warm between invocations briefly.
let overviewCache: { value: CatalogOverview; expiresAt: number } | null = null;
const OVERVIEW_TTL_MS = 5 * 60_000;

async function getOverview(client: ReturnType<typeof createClient>): Promise<CatalogOverview> {
  if (overviewCache && overviewCache.expiresAt > Date.now()) {
    return overviewCache.value;
  }
  const [vendorsRes, categoriesRes, productCountRes] = await Promise.all([
    client.from('vendors').select('id, name').order('name'),
    client.from('categories').select('id, name').order('sort_order'),
    client.from('products').select('id', { count: 'exact', head: true }),
  ]);
  const value: CatalogOverview = {
    productCount: productCountRes.count ?? 0,
    vendors: vendorsRes.data ?? [],
    categories: categoriesRes.data ?? [],
  };
  overviewCache = { value, expiresAt: Date.now() + OVERVIEW_TTL_MS };
  return value;
}

/** Pull the most relevant products for the user's last message. */
async function searchProducts(
  client: ReturnType<typeof createClient>,
  query: string,
  limit = 12,
): Promise<CatalogMatch[]> {
  const terms = tokenize(query);
  if (terms.length === 0) return [];

  // Build a PostgREST `or=(...)` filter: any term ILIKE any of name/part_number/description.
  const orParts: string[] = [];
  for (const term of terms) {
    const escaped = term.replace(/[%_,*()]/g, ''); // strip filter metacharacters
    if (!escaped) continue;
    orParts.push(`name.ilike.*${escaped}*`);
    orParts.push(`part_number.ilike.*${escaped}*`);
    orParts.push(`description.ilike.*${escaped}*`);
  }
  if (orParts.length === 0) return [];

  const { data, error } = await client
    .from('products')
    .select(
      'id, name, part_number, vendor_id, category_id, description, lifecycle, price, price_currency, in_stock',
    )
    .or(orParts.join(','))
    .limit(limit);

  if (error) {
    console.error('searchProducts error:', error.message);
    return [];
  }
  return (data ?? []) as CatalogMatch[];
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'have', 'has', 'are', 'was', 'were',
  'from', 'about', 'what', 'which', 'who', 'how', 'where', 'when', 'why', 'can',
  'you', 'your', 'our', 'any', 'all', 'some', 'into', 'tell', 'show', 'find',
  'list', 'give', 'get', 'need', 'want', 'looking', 'between', 'compare',
  'best', 'good', 'better', 'cheap', 'cheapest', 'most', 'just', 'product', 'products',
]);

function tokenize(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.toLowerCase().split(/[^a-z0-9-]+/)) {
    if (raw.length < 3) continue;
    if (STOPWORDS.has(raw)) continue;
    if (seen.has(raw)) continue;
    seen.add(raw);
    out.push(raw);
    if (out.length >= 8) break;
  }
  return out;
}

function formatOverview(o: CatalogOverview): string {
  const vendorList = o.vendors.map((v) => v.name).join(', ');
  const categoryList = o.categories.map((c) => c.name).join(', ');
  return [
    `Catalog totals: ${o.productCount} products across ${o.vendors.length} vendors and ${o.categories.length} categories.`,
    `Vendors: ${vendorList}.`,
    `Categories: ${categoryList}.`,
  ].join('\n');
}

function formatMatches(matches: CatalogMatch[]): string {
  if (matches.length === 0) return '';
  const lines = matches.map((p) => {
    const price = p.price !== null ? `${p.price} ${p.price_currency ?? 'USD'}` : 'price n/a';
    const stock = p.in_stock ? 'in stock' : 'out of stock';
    const desc = p.description ? ` — ${p.description.slice(0, 120)}` : '';
    return `- ${p.part_number} (${p.name}) · vendor=${p.vendor_id} · category=${p.category_id} · ${p.lifecycle} · ${price} · ${stock}${desc}`;
  });
  return `Relevant catalog matches (top ${matches.length}):\n${lines.join('\n')}`;
}

function formatActiveContext(ctx: RequestBody['context']): string {
  if (ctx.kind === 'product' && ctx.product) {
    const p = ctx.product;
    const specsLines = (p.specs ?? []).map((s) => `  - ${s.label}: ${s.value}`).join('\n');
    const priceLine =
      p.price !== undefined && p.priceCurrency
        ? `Price: ${p.price} ${p.priceCurrency}`
        : 'Price: not available';
    return [
      'Active product context (the user is currently viewing this product):',
      `Name: ${p.name}`,
      `Part number: ${p.partNumber}`,
      p.vendor ? `Vendor: ${p.vendor}` : '',
      p.category ? `Category: ${p.category}` : '',
      p.lifecycle ? `Lifecycle: ${p.lifecycle}` : '',
      priceLine,
      p.description ? `Description: ${p.description}` : '',
      specsLines ? `Specs:\n${specsLines}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }
  if (ctx.kind === 'retrofit' && ctx.retrofit) {
    const r = ctx.retrofit;
    return [
      'Active retrofit migration:',
      `Old part: ${r.oldPart.partNumber} (${r.oldPart.name})${r.oldPart.manufacturer ? ' — ' + r.oldPart.manufacturer : ''}`,
      `New part: ${r.newPart.partNumber} (${r.newPart.name})${r.newPart.manufacturer ? ' — ' + r.newPart.manufacturer : ''}`,
      'Discuss compatibility, wiring changes, panel space, programming migration, and procurement when relevant.',
    ].join('\n');
  }
  return '';
}

async function buildSystemPrompt(
  client: ReturnType<typeof createClient>,
  ctx: RequestBody['context'],
  lastUserMessage: string,
): Promise<string> {
  // Fan out the two queries in parallel.
  const [overview, matches] = await Promise.all([
    getOverview(client),
    searchProducts(client, lastUserMessage),
  ]);

  return [
    BASE_SYSTEM,
    '',
    formatOverview(overview),
    '',
    formatActiveContext(ctx),
    '',
    formatMatches(matches),
  ]
    .filter((s) => s.trim().length > 0)
    .join('\n');
}

// ---------- JSON helpers ----------------------------------------------------

function json(body: unknown, init: ResponseInit = {}, req: Request) {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      ...corsHeaders(req),
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
}

// ---------- Main handler ----------------------------------------------------

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return json({ error: 'method_not_allowed' }, { status: 405 }, req);
  }
  if (!OPENROUTER_API_KEY) {
    return json({ error: 'server_misconfigured', detail: 'OPENROUTER_API_KEY missing' }, { status: 500 }, req);
  }

  // ---- Auth ---------------------------------------------------------------
  const authHeader = req.headers.get('authorization') ?? '';
  const accessToken = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!accessToken) {
    return json({ error: 'unauthorized' }, { status: 401 }, req);
  }

  // Two clients: one as the caller (to verify the JWT), one as service-role
  // (to bypass RLS for usage writes).
  const userClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) {
    return json({ error: 'unauthorized', detail: userError?.message }, { status: 401 }, req);
  }
  const userId = userData.user.id;

  // ---- Profile ------------------------------------------------------------
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('role, plan')
    .eq('id', userId)
    .maybeSingle();

  if (profileError) {
    return json({ error: 'profile_lookup_failed', detail: profileError.message }, { status: 500 }, req);
  }
  const role = (profile?.role as 'user' | 'admin' | undefined) ?? 'user';
  const plan = (profile?.plan as 'free' | 'premium' | undefined) ?? 'free';

  // ---- Quota --------------------------------------------------------------
  const limit = role === 'admin' ? Infinity : PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;

  if (limit !== Infinity) {
    const today = new Date().toISOString().slice(0, 10);
    const { data: usage } = await adminClient
      .from('chat_usage')
      .select('prompt_tokens, completion_tokens')
      .eq('user_id', userId)
      .eq('date', today)
      .maybeSingle();

    const used = (usage?.prompt_tokens ?? 0) + (usage?.completion_tokens ?? 0);
    if (used >= limit) {
      return json(
        { error: 'quota_exceeded', limit, used, plan, role },
        { status: 429 },
        req,
      );
    }
  }

  // ---- Request body -------------------------------------------------------
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return json({ error: 'invalid_json' }, { status: 400 }, req);
  }
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return json({ error: 'messages_required' }, { status: 400 }, req);
  }

  // Last user message drives catalog retrieval (RAG-lite over the products table).
  const lastUserMessage =
    [...body.messages].reverse().find((m) => m.role === 'user')?.content ?? '';

  const systemPrompt = await buildSystemPrompt(
    adminClient,
    body.context ?? { kind: 'general' },
    lastUserMessage,
  );

  // Keep at most last 6 messages to bound prompt cost on free-tier models.
  const recent = body.messages.slice(-6);
  const llmMessages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    ...recent.map((m) => ({ role: m.role, content: m.content })),
  ];

  // ---- Call OpenRouter (streaming) ----------------------------------------
  const upstream = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      // Optional but recommended by OpenRouter for analytics:
      'HTTP-Referer': req.headers.get('origin') ?? 'https://rover-iq.app',
      'X-Title': 'Rover IQ',
    },
    body: JSON.stringify({
      model: ROVER_MODEL,
      stream: true,
      messages: llmMessages,
      // OpenRouter extension: include final usage chunk in the stream.
      usage: { include: true },
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => '');
    return json(
      { error: 'upstream_error', status: upstream.status, detail: detail.slice(0, 500) },
      { status: 502 },
      req,
    );
  }

  // ---- Pipe SSE through, capture token usage -------------------------------
  let promptTokens = 0;
  let completionTokens = 0;

  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = '';

  const transformStream = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      // Forward the raw chunk to the client immediately for low-latency streaming.
      controller.enqueue(chunk);

      // Also parse a copy to extract the final usage block.
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const json = JSON.parse(payload);
          if (json.usage) {
            promptTokens = json.usage.prompt_tokens ?? promptTokens;
            completionTokens = json.usage.completion_tokens ?? completionTokens;
          }
        } catch {
          // Not all chunks are JSON (some are heartbeats); ignore.
        }
      }
    },
    async flush() {
      // After the stream closes, write the usage row.
      if (promptTokens > 0 || completionTokens > 0) {
        await adminClient.rpc('increment_chat_usage', {
          p_user_id: userId,
          p_prompt_tokens: promptTokens,
          p_completion_tokens: completionTokens,
        });
      }
    },
  });

  // Keep the encoder reference (Deno tree-shakes if unused — silence warning).
  void encoder;

  return new Response(upstream.body.pipeThrough(transformStream), {
    headers: {
      ...corsHeaders(req),
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
});
