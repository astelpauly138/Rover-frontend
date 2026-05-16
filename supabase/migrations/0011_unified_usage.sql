-- Migration: rename chat_usage → usage and add `type` column
--
-- The same table now tracks tokens for BOTH features:
--   • type='ask_rover'      — Ollama chatbot
--   • type='project_studio' — Anthropic doc generation
--
-- Primary key extended to (user_id, date, type) so each (user, day, feature)
-- triple has its own row. The increment_usage(...) RPC handles atomic
-- upsert+increment so two concurrent requests can't lose a count.
--
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run.

-- ---------------------------------------------------------------------------
-- 1. Rename the table.
-- ---------------------------------------------------------------------------
alter table public.chat_usage rename to usage;

-- ---------------------------------------------------------------------------
-- 2. Add the `type` column. Default 'ask_rover' so the backfill matches the
--    historical contents of the table (every existing row is chatbot
--    tokens). After backfill we DROP the default so new code must specify
--    the type explicitly — that way a missing `type` raises a NOT NULL
--    error instead of silently miscategorising the row.
-- ---------------------------------------------------------------------------
alter table public.usage
  add column type text not null default 'ask_rover'
  check (type in ('ask_rover', 'project_studio'));

alter table public.usage alter column type drop default;

-- ---------------------------------------------------------------------------
-- 3. Extend the primary key to include `type`.
-- ---------------------------------------------------------------------------
alter table public.usage drop constraint chat_usage_pkey;
alter table public.usage add constraint usage_pkey primary key (user_id, date, type);

-- ---------------------------------------------------------------------------
-- 4. Replace the old RPC with one that takes the type parameter. Atomic
--    upsert + increment so concurrent requests can't clobber each other.
-- ---------------------------------------------------------------------------
drop function if exists public.increment_chat_usage(uuid, int, int);

create or replace function public.increment_usage(
  p_user_id            uuid,
  p_type               text,
  p_prompt_tokens      int,
  p_completion_tokens  int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_type not in ('ask_rover', 'project_studio') then
    raise exception 'invalid usage type: %', p_type;
  end if;

  insert into public.usage as u (
    user_id, date, type,
    prompt_tokens, completion_tokens, message_count,
    updated_at
  )
  values (
    p_user_id, current_date, p_type,
    greatest(p_prompt_tokens, 0), greatest(p_completion_tokens, 0), 1,
    now()
  )
  on conflict (user_id, date, type)
  do update set
    prompt_tokens     = u.prompt_tokens     + excluded.prompt_tokens,
    completion_tokens = u.completion_tokens + excluded.completion_tokens,
    message_count     = u.message_count     + 1,
    updated_at        = now();
end;
$$;

-- Only the backend (service_role) calls this. Granting to authenticated
-- would let any logged-in user pass any p_user_id and inflate someone
-- else's counters — the IDOR defense is "backend only".
revoke all on function public.increment_usage(uuid, text, int, int) from public;
grant execute on function public.increment_usage(uuid, text, int, int) to service_role;
