-- Rover App — Supabase schema
-- Run this once in the Supabase SQL Editor (Project → SQL Editor → New query → paste → Run).
-- Safe to re-run: every CREATE uses IF NOT EXISTS / OR REPLACE.

-- =============================================================================
-- Tables
-- =============================================================================

create table if not exists public.vendors (
  id            text primary key,
  name          text not null,
  description   text,
  accent_color  text,
  created_at    timestamptz not null default now()
);

create table if not exists public.categories (
  id           text primary key,
  name         text not null,
  description  text,
  icon         text,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

create table if not exists public.products (
  id              text primary key,
  name            text not null,
  part_number     text not null,
  vendor_id       text not null references public.vendors(id) on delete cascade,
  category_id     text not null references public.categories(id) on delete restrict,
  description     text,
  specs           jsonb not null default '[]'::jsonb,
  in_stock        boolean not null default true,
  tags            text[] not null default '{}',
  price           numeric(12,2),
  price_currency  text check (price_currency in ('USD','EUR','AED')),
  lifecycle       text not null check (lifecycle in ('active','end-of-life','discontinued')),
  created_at      timestamptz not null default now()
);

create index if not exists products_vendor_idx    on public.products (vendor_id);
create index if not exists products_category_idx  on public.products (category_id);
create index if not exists products_lifecycle_idx on public.products (lifecycle);
create index if not exists products_tags_gin      on public.products using gin (tags);
create index if not exists products_specs_gin     on public.products using gin (specs jsonb_path_ops);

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
  plan_expires_at timestamptz,           -- null = never expires (admins)
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Idempotent column additions (for projects where the table already exists)
alter table public.profiles add column if not exists role            text not null default 'user';
alter table public.profiles add column if not exists plan_expires_at timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_role_check') then
    alter table public.profiles add constraint profiles_role_check check (role in ('user','admin'));
  end if;
end $$;

-- =============================================================================
-- Admin allow-list — these emails get role='admin', plan='premium', no expiry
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

create table if not exists public.bom_items (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users(id) on delete cascade,
  original_part_number     text not null,
  original_name            text not null,
  manufacturer             text,
  quantity                 int not null default 1,
  lifecycle                text not null check (lifecycle in ('active','end-of-life','discontinued')),
  recommended_part_number  text,
  recommended_name         text,
  recommended_product_id   text references public.products(id) on delete set null,
  old_physical             jsonb,
  new_physical             jsonb,
  old_wiring               jsonb,
  new_wiring               jsonb,
  roi                      jsonb,
  engineer_note            text,
  confidence               int not null default 0 check (confidence between 0 and 100),
  created_at               timestamptz not null default now()
);

create index if not exists bom_items_user_idx on public.bom_items (user_id);

-- =============================================================================
-- Auto-create profile on user signup
-- =============================================================================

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
    null  -- never expires for admins; free users have null too (no plan)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep `updated_at` fresh on profile updates.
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

-- =============================================================================
-- Row-Level Security
-- =============================================================================

alter table public.vendors    enable row level security;
alter table public.categories enable row level security;
alter table public.products   enable row level security;
alter table public.news       enable row level security;
alter table public.profiles   enable row level security;
alter table public.bom_items  enable row level security;

-- Catalog: any authenticated user can read.
drop policy if exists "Authenticated read vendors"    on public.vendors;
drop policy if exists "Authenticated read categories" on public.categories;
drop policy if exists "Authenticated read products"   on public.products;
drop policy if exists "Authenticated read news"       on public.news;

create policy "Authenticated read vendors"    on public.vendors    for select using (auth.role() = 'authenticated');
create policy "Authenticated read categories" on public.categories for select using (auth.role() = 'authenticated');
create policy "Authenticated read products"   on public.products   for select using (auth.role() = 'authenticated');
create policy "Authenticated read news"       on public.news       for select using (auth.role() = 'authenticated');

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

-- =============================================================================
-- Backfill: promote any existing admin-list user already in auth.users
-- Safe to re-run.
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
-- Ask Rover — daily token usage tracking
-- =============================================================================

create table if not exists public.chat_usage (
  user_id            uuid not null references auth.users(id) on delete cascade,
  date               date not null default current_date,
  prompt_tokens      int  not null default 0,
  completion_tokens  int  not null default 0,
  message_count      int  not null default 0,
  updated_at         timestamptz not null default now(),
  primary key (user_id, date)
);

alter table public.chat_usage enable row level security;

drop policy if exists "Users read own usage" on public.chat_usage;
create policy "Users read own usage"
  on public.chat_usage for select
  using (auth.uid() = user_id);
-- Inserts/updates happen only from the edge function (service-role) — no client policy needed.

-- Atomic increment used by the edge function after a successful chat call.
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
