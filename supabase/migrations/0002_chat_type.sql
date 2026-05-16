-- Migration: split chat_messages into chat vs retrofit conversations.
-- The `type` column already exists in production; this migration updates the
-- session-listing RPCs and adds the retrofit equivalent.

-- =============================================================================
-- Indexes — the type filter joins the existing user / session predicates
-- =============================================================================

create index if not exists chat_messages_user_type_created_idx
  on public.chat_messages (user_id, type, created_at desc);

create index if not exists chat_messages_user_session_type_idx
  on public.chat_messages (user_id, session_id, type, created_at, id);

-- =============================================================================
-- RPCs — one per conversation type
-- =============================================================================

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
