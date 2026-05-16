-- Migration: allow type='retrofit_chat' on chat_messages.
-- The chatbot backend uses this type for free-form follow-ups inside Retrofit
-- Studio (POST /chat with type='retrofit_chat'). They share session_id with
-- the structured retrofit analysis but stay in their own lane via the type.

-- Drop and recreate the CHECK constraint (no IF NOT EXISTS for CHECKs).
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'chat_messages_type_check'
      and conrelid = 'public.chat_messages'::regclass
  ) then
    alter table public.chat_messages drop constraint chat_messages_type_check;
  end if;
end$$;

alter table public.chat_messages
  add constraint chat_messages_type_check
  check (type in ('chat','retrofit','retrofit_chat'));
