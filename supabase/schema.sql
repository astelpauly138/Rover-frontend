-- Rover App — Supabase schema
-- Run this in the Supabase SQL Editor (Project → SQL Editor → New query → paste → Run).
-- Safe to re-run: every CREATE uses IF NOT EXISTS / OR REPLACE.
--
-- This file is the source of truth for tables, RLS, indexes, and RPCs.
-- The performance-critical pieces (trigram indexes, composite indexes, RPCs)
-- are at the bottom — apply them once after the tables are in place.

-- =============================================================================
-- Extensions
-- =============================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;     -- trigram fuzzy/ILIKE indexes
create extension if not exists vector;      -- pgvector for product embeddings

-- =============================================================================
-- Tables
-- =============================================================================

create table if not exists public.manufacturers (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  country      text,
  website      text,
  created_at   timestamptz not null default now()
);

create table if not exists public.categories (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  description  text,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

create table if not exists public.products (
  id                       uuid primary key default gen_random_uuid(),
  manufacturer_id          uuid not null references public.manufacturers(id) on delete cascade,
  category_id              uuid not null references public.categories(id) on delete restrict,
  manufacturer_part_number text not null,
  name                     text not null,
  description              text,
  series                   text,
  family                   text,
  specifications           jsonb not null default '{}'::jsonb,
  lifecycle                text not null default 'unknown'
                              check (lifecycle in ('active','end-of-life','discontinued','unknown')),
  price                    numeric(12,2),
  currency                 text check (currency in ('USD','EUR','AED')),
  in_stock                 boolean not null default false,
  source                   text,
  source_url               text,
  image_url                text,
  datasheet_url            text,
  scraped_at               timestamptz,
  embedding                vector(768),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

create table if not exists public.news (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  date        date not null,
  summary     text,
  source      text,
  created_at  timestamptz not null default now()
);

create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  full_name       text not null,
  company         text,
  phone           text,
  role            text not null default 'user' check (role in ('user','admin')),
  plan            text not null default 'free' check (plan in ('free','premium')),
  plan_started    timestamptz,
  plan_expires_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id          bigserial primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  session_id  text not null,
  role        text not null check (role in ('user','assistant')),
  content     text not null,
  title       text,
  type        text not null default 'chat' check (type in ('chat','retrofit','retrofit_chat')),
  created_at  timestamptz not null default now()
);

create table if not exists public.chat_usage (
  user_id            uuid not null references auth.users(id) on delete cascade,
  date               date not null default current_date,
  prompt_tokens      int  not null default 0,
  completion_tokens  int  not null default 0,
  message_count      int  not null default 0,
  updated_at         timestamptz not null default now(),
  primary key (user_id, date)
);

create table if not exists public.bom_items (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users(id) on delete cascade,
  original_part_number     text not null,
  original_name            text not null,
  manufacturer             text,
  quantity                 int not null default 1,
  lifecycle                text not null check (lifecycle in ('active','end-of-life','discontinued','unknown')),
  recommended_part_number  text,
  recommended_name         text,
  recommended_product_id   uuid references public.products(id) on delete set null,
  old_physical             jsonb,
  new_physical             jsonb,
  old_wiring               jsonb,
  new_wiring               jsonb,
  roi                      jsonb,
  engineer_note            text,
  confidence               int not null default 0 check (confidence between 0 and 100),
  created_at               timestamptz not null default now()
);

-- =============================================================================
-- Indexes — driven by the queries we actually run
-- =============================================================================

-- Foreign-key lookups for product list pages.
create index if not exists products_manufacturer_idx on public.products (manufacturer_id);
create index if not exists products_category_idx     on public.products (category_id);
create index if not exists products_lifecycle_idx    on public.products (lifecycle);

-- Trigram indexes power case-insensitive substring search (ILIKE '%term%')
-- used by /api/search and the chat edge function. Without these, search does a
-- sequential scan and gets slower as the catalog grows.
create index if not exists products_name_trgm_idx
  on public.products using gin (name gin_trgm_ops);
create index if not exists products_part_number_trgm_idx
  on public.products using gin (manufacturer_part_number gin_trgm_ops);
create index if not exists products_description_trgm_idx
  on public.products using gin (description gin_trgm_ops);

-- JSON specifications lookup (only useful if we filter by spec keys).
create index if not exists products_specs_gin_idx
  on public.products using gin (specifications jsonb_path_ops);

-- Chat history queries: sessions list (user, created_at desc) + per-session
-- messages (user, session, created_at, id). Composite indexes match query order.
create index if not exists chat_messages_user_created_idx
  on public.chat_messages (user_id, created_at desc);
create index if not exists chat_messages_user_session_idx
  on public.chat_messages (user_id, session_id, created_at, id);
create index if not exists chat_messages_user_type_created_idx
  on public.chat_messages (user_id, type, created_at desc);
create index if not exists chat_messages_user_session_type_idx
  on public.chat_messages (user_id, session_id, type, created_at, id);

create index if not exists bom_items_user_idx on public.bom_items (user_id);

-- =============================================================================
-- Auto-create profile on user signup (admin allow-list)
-- =============================================================================

create or replace function public.is_admin_email(email text)
returns boolean
language sql
immutable
as $$
  select lower(email) = any(array[
    'devops@analytica-data.com'
  ]::text[]);
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_admin boolean := public.is_admin_email(new.email);
begin
  insert into public.profiles (
    id, full_name, company, phone,
    role, plan, plan_started, plan_expires_at
  ) values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'company',
    new.raw_user_meta_data->>'phone',
    case when is_admin then 'admin'   else 'user' end,
    case when is_admin then 'premium' else 'free' end,
    case when is_admin then now()     else null   end,
    null
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at
  before update on public.products
  for each row execute function public.touch_updated_at();

-- =============================================================================
-- Row-Level Security
-- =============================================================================

alter table public.manufacturers enable row level security;
alter table public.categories    enable row level security;
alter table public.products      enable row level security;
alter table public.news          enable row level security;
alter table public.profiles      enable row level security;
alter table public.bom_items     enable row level security;
alter table public.chat_usage    enable row level security;
alter table public.chat_messages enable row level security;

-- Catalog: public read (anon + authenticated). Required so the FastAPI
-- backend can use the anon key instead of service-role.
drop policy if exists "Public read manufacturers" on public.manufacturers;
drop policy if exists "Public read categories"    on public.categories;
drop policy if exists "Public read products"      on public.products;
drop policy if exists "Public read news"          on public.news;

create policy "Public read manufacturers" on public.manufacturers for select using (true);
create policy "Public read categories"    on public.categories    for select using (true);
create policy "Public read products"      on public.products      for select using (true);
create policy "Public read news"          on public.news          for select using (true);

-- Profiles: own row only.
drop policy if exists "Users read own profile"   on public.profiles;
drop policy if exists "Users update own profile" on public.profiles;

create policy "Users read own profile"   on public.profiles for select using (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

-- BOM items: own rows only, full CRUD.
drop policy if exists "Users CRUD own BOM items" on public.bom_items;
create policy "Users CRUD own BOM items"
  on public.bom_items
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Chat usage: users read their own row. Writes go through the service-role
-- edge function via increment_chat_usage().
drop policy if exists "Users read own usage" on public.chat_usage;
create policy "Users read own usage"
  on public.chat_usage for select
  using (auth.uid() = user_id);

-- Chat messages: users read/write their own. The chatbot backend writes via
-- service-role; this policy lets the React app read history directly if needed.
drop policy if exists "Users read own chat messages" on public.chat_messages;
create policy "Users read own chat messages"
  on public.chat_messages for select
  using (auth.uid() = user_id);

-- =============================================================================
-- Backfill admins
-- =============================================================================

update public.profiles p
set role            = 'admin',
    plan            = 'premium',
    plan_started    = coalesce(p.plan_started, now()),
    plan_expires_at = null
from auth.users u
where u.id = p.id
  and public.is_admin_email(u.email);

-- =============================================================================
-- Chat token usage — atomic increment from the edge function
-- =============================================================================

create or replace function public.increment_chat_usage(
  p_user_id uuid,
  p_prompt_tokens int,
  p_completion_tokens int
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.chat_usage (user_id, date, prompt_tokens, completion_tokens, message_count)
  values (p_user_id, current_date, p_prompt_tokens, p_completion_tokens, 1)
  on conflict (user_id, date) do update
    set prompt_tokens     = chat_usage.prompt_tokens     + excluded.prompt_tokens,
        completion_tokens = chat_usage.completion_tokens + excluded.completion_tokens,
        message_count     = chat_usage.message_count     + 1,
        updated_at        = now();
end;
$$;

-- =============================================================================
-- RPCs — replace Python-side aggregation in the FastAPI backend
-- All return json so PostgREST sends a single round-trip.
-- =============================================================================

-- /api/stats — three counts in one query.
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
    and type = 'chat'
  group by session_id
  having (array_agg(title) filter (where title is not null))[1] is not null
  order by max(created_at) desc;
$$;

create or replace function public.get_retrofit_sessions(p_user_id uuid)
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
    and type = 'retrofit'
  group by session_id
  having (array_agg(title) filter (where title is not null))[1] is not null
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

-- Trigram-indexed product search. Ranks by similarity, returns top N.
-- Used by /api/search (autocomplete) and the RAG backend's chat retrieval step.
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
  from public.products p
  where
    p.name ilike '%' || p_query || '%'
    or p.manufacturer_part_number ilike '%' || p_query || '%'
    or p.description ilike '%' || p_query || '%'
  order by similarity desc, p.name asc
  limit p_limit;
$$;


-- Retrofit-eligible product search (subset of products that have an embedding).
-- Used by /api/retrofit-suggest (Retrofit Studio type-ahead). Same anti-coalesce
-- shape as search_products_trgm so the trigram indexes can be used; coalesce
-- stays only in the SELECT to keep similarity() safe against NULL description.
create or replace function public.search_retrofittable_products(
  p_query text,
  p_limit int default 8
)
returns table (
  id uuid,
  manufacturer_part_number text,
  name text,
  manufacturer_id uuid,
  category_id uuid,
  description text,
  lifecycle text,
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
    greatest(
      similarity(p.name, p_query),
      similarity(p.manufacturer_part_number, p_query),
      similarity(coalesce(p.description, ''), p_query)
    ) as similarity
  from public.products p
  where p.embedding is not null
    and (
      p.name ilike '%' || p_query || '%'
      or p.manufacturer_part_number ilike '%' || p_query || '%'
      or p.description ilike '%' || p_query || '%'
    )
  order by similarity desc, p.name asc
  limit p_limit;
$$;
