-- Migration: one-time backfill of project_studio rows into public.usage
--
-- Migration 0011 renamed chat_usage → usage and added the type column.
-- Migration 0012 added the get_usage_summary RPC that the Analytics page
-- reads.
--
-- But the new backend code (project_studio/router.py → _record_usage) only
-- starts recording NEW doc generations. Any project_documents row written
-- BEFORE the new code shipped has its tokens stored only on
-- project_documents.*_tokens — so the Analytics chart and "Tokens by
-- feature" split show 0 for Project Studio until users generate fresh docs.
--
-- This script imports those historical tokens into public.usage with
-- type='project_studio', grouped by (user_id, generated_at::date) so the
-- daily series matches the actual generation dates.
--
-- Idempotent: if a (user_id, date, 'project_studio') row already exists in
-- public.usage (e.g. the user generated a new doc today AFTER the new code
-- shipped), we ADD the backfilled tokens to it. We filter on total_tokens > 0
-- so docs saved AFTER the frontend stopped sending token fields (they now
-- have zeros in project_documents) are skipped — preventing double-count.
--
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run.

insert into public.usage (
  user_id, date, type,
  prompt_tokens, completion_tokens, message_count,
  updated_at
)
select
  d.user_id,
  d.generated_at::date            as date,
  'project_studio'                as type,
  -- prompt = regular input + cache creation + cache read (matches what
  -- _record_usage does for new generations).
  sum(
    coalesce(d.input_tokens, 0)
    + coalesce(d.cache_creation_input_tokens, 0)
    + coalesce(d.cache_read_input_tokens, 0)
  )::int                          as prompt_tokens,
  sum(coalesce(d.output_tokens, 0))::int as completion_tokens,
  count(*)::int                   as message_count,
  now()                           as updated_at
from public.project_documents d
where d.total_tokens > 0           -- skip rows that never had measured tokens
group by d.user_id, d.generated_at::date
on conflict (user_id, date, type) do update set
  prompt_tokens     = public.usage.prompt_tokens     + excluded.prompt_tokens,
  completion_tokens = public.usage.completion_tokens + excluded.completion_tokens,
  message_count     = public.usage.message_count     + excluded.message_count,
  updated_at        = now();

-- Sanity check (uncomment to run manually):
-- select user_id, date, type, prompt_tokens, completion_tokens, message_count
-- from public.usage
-- where type = 'project_studio'
-- order by user_id, date;
