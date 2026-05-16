-- Migration: increment_chat_usage RPC
--
-- Atomic upsert+increment for the chat_usage table. Called from the backend
-- (chatbot/router.py → record_chat_usage) after every Ask Rover response so
-- the Analytics page's daily-tokens chart stays accurate.
--
-- We use a Postgres function rather than a plain PostgREST upsert because
-- upsert REPLACES values on conflict — we need to ADD to existing counters.
-- Doing the increment in SQL also avoids a read-modify-write race when two
-- chat messages from the same user land within milliseconds.
--
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run.

create or replace function public.increment_chat_usage(
  p_user_id          uuid,
  p_prompt_tokens    int,
  p_completion_tokens int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.chat_usage as cu (
    user_id, date,
    prompt_tokens, completion_tokens, message_count,
    updated_at
  )
  values (
    p_user_id, current_date,
    greatest(p_prompt_tokens, 0), greatest(p_completion_tokens, 0), 1,
    now()
  )
  on conflict (user_id, date)
  do update set
    prompt_tokens     = cu.prompt_tokens     + excluded.prompt_tokens,
    completion_tokens = cu.completion_tokens + excluded.completion_tokens,
    message_count     = cu.message_count     + 1,
    updated_at        = now();
end;
$$;

-- Only the backend (service_role) calls this. authenticated users never call
-- it directly — if they did, they could pass any p_user_id and inflate
-- someone else's counters. The IDOR defense is "backend only".
revoke all on function public.increment_chat_usage(uuid, int, int) from public;
grant execute on function public.increment_chat_usage(uuid, int, int) to service_role;
