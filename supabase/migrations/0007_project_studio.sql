-- Migration: Project Studio persistence.
--
-- Until now Project Studio kept everything in localStorage — projects vanish
-- on a cache clear, no multi-device sync. This migration moves the storage
-- to Supabase so projects belong to the user account, not the browser.
--
-- Three tables:
--   projects           — the wizard data + status of each saved project
--   project_documents  — generated docs (Markdown content, token usage, etc.)
--   company_profiles   — per-user branding embedded into PDFs
--
-- Vendor toggles (vendor_status) are intentionally NOT included — no settings
-- UI surfaces them yet. Add later when there's actual demand.
--
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run: every statement uses IF NOT EXISTS / OR REPLACE.

-- =============================================================================
-- 1. projects — one row per saved project
-- =============================================================================

create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,

  -- Identity (mirrors ProjectWizardData identity fields)
  name          text not null,
  reference_tag text,
  client_name   text,

  -- Lifecycle
  status        text not null default 'draft'
                check (status in ('draft', 'in_progress', 'complete', 'archived')),

  -- Full wizard payload (all 8 steps) — let the schema be the JSON shape so
  -- adding new wizard fields doesn't require a migration.
  wizard_data   jsonb not null default '{}'::jsonb,

  -- Which outputs the user picked for generation
  selected_outputs text[] not null default '{}',

  -- Progress counters for the dashboard cards
  generated_count int not null default 0,
  total_unlocked  int not null default 0,

  -- Per-field change timestamps (for stale-doc detection on regenerate)
  wizard_data_changes jsonb not null default '{}'::jsonb,

  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Keep updated_at fresh on every UPDATE (uses the existing touch_updated_at()
-- trigger function from your earlier migrations — falls back to inline if not
-- present).
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'touch_updated_at') then
    create or replace function public.touch_updated_at() returns trigger
      language plpgsql as $f$
      begin new.updated_at = now(); return new; end;
    $f$;
  end if;
end$$;

drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at
  before update on public.projects
  for each row execute function public.touch_updated_at();

-- =============================================================================
-- 2. project_documents — one row per generated document
-- =============================================================================

create table if not exists public.project_documents (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references public.projects(id) on delete cascade,
  -- Denormalized for fast RLS checks (no join needed when filtering by owner)
  user_id       uuid not null references auth.users(id) on delete cascade,

  document_type text not null,        -- BOQ / CONTROL_PHILOSOPHY / IO_LIST / etc.
  title         text not null,
  content       text not null,        -- the generated Markdown body

  status        text not null default 'complete'
                check (status in ('generating', 'complete', 'error')),
  version       int  not null default 1,

  generated_at         timestamptz not null default now(),
  -- Snapshot of project.updated_at at the moment of generation. If the
  -- project is later edited, projects.updated_at > project_snapshot_at →
  -- the doc is stale and the UI shows a "regenerate?" badge.
  project_snapshot_at  timestamptz not null default now(),

  -- Anthropic-style token usage (fed by AnalyticsPage)
  input_tokens                int not null default 0,
  output_tokens               int not null default 0,
  cache_creation_input_tokens int not null default 0,
  cache_read_input_tokens     int not null default 0,
  total_tokens                int not null default 0,
  model         text
);

-- =============================================================================
-- 3. company_profiles — per-user branding for PDF cover pages / headers
-- =============================================================================

create table if not exists public.company_profiles (
  user_id          uuid primary key references auth.users(id) on delete cascade,

  company_name     text,
  tagline          text,
  primary_color    text,        -- "#1a3a6e" — used as the PDF accent color
  secondary_color  text,
  -- Store the logo image in Supabase Storage and save its public URL here.
  -- (Storing the full data URL in Postgres works but bloats every row read.)
  logo_url         text,

  address_line1    text,
  address_line2    text,
  city             text,
  country          text,

  phone            text,
  email            text,
  website          text,

  -- Signature block on cover page
  authorized_name  text,
  authorized_title text,

  updated_at       timestamptz not null default now()
);

drop trigger if exists company_profiles_touch_updated_at on public.company_profiles;
create trigger company_profiles_touch_updated_at
  before update on public.company_profiles
  for each row execute function public.touch_updated_at();

-- =============================================================================
-- 4. Indexes — match the queries the frontend will run
-- =============================================================================

-- Dashboard: "list my projects, newest first"
create index if not exists projects_user_updated_idx
  on public.projects (user_id, updated_at desc);

-- Project detail: "fetch all docs for project X"
create index if not exists project_documents_project_idx
  on public.project_documents (project_id);

-- Analytics page: "all token usage for a user, by date"
create index if not exists project_documents_user_generated_idx
  on public.project_documents (user_id, generated_at desc);

-- =============================================================================
-- 5. RLS — every row is owned by exactly one user. Period.
-- =============================================================================

alter table public.projects          enable row level security;
alter table public.project_documents enable row level security;
alter table public.company_profiles  enable row level security;

drop policy if exists "user owns projects"          on public.projects;
drop policy if exists "user owns project documents" on public.project_documents;
drop policy if exists "user owns company profile"   on public.company_profiles;

create policy "user owns projects"
  on public.projects
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "user owns project documents"
  on public.project_documents
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "user owns company profile"
  on public.company_profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
