-- Migration: get_usage_summary RPC — powers the Analytics page.
--
-- Returns ALL the data the Analytics page needs in one round-trip:
--   • totals per type           — Ask Rover / Project Studio totals over the window
--   • active_days               — distinct dates with activity in the window
--   • daily                     — continuous date series (one row per day,
--                                  zero-padded for days with no activity) so
--                                  the chart can draw two smooth lines
--   • today_tokens              — today's total across both types
--
-- Single SQL function (not plpgsql) so the planner can inline it. Marked
-- STABLE because the result only depends on the inputs + table state (no
-- side effects).
--
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run.

create or replace function public.get_usage_summary(
  p_user_id uuid,
  p_days    int
)
returns json
language sql
stable
security definer
set search_path = public
as $$
  with
    v_range(since) as (
      select current_date - (greatest(p_days, 1) - 1)
    ),
    by_type as (
      select
        u.type,
        coalesce(sum(u.prompt_tokens), 0)::int     as prompt,
        coalesce(sum(u.completion_tokens), 0)::int as completion,
        coalesce(sum(u.message_count), 0)::int     as messages
      from public.usage u, v_range
      where u.user_id = p_user_id and u.date >= v_range.since
      group by u.type
    ),
    daily_dates as (
      select gs::date as date
      from v_range, generate_series(v_range.since, current_date, '1 day'::interval) gs
    ),
    daily_tokens as (
      select
        d.date,
        coalesce(sum(case when u.type = 'ask_rover'
                          then u.prompt_tokens + u.completion_tokens end), 0)::int as ask_rover,
        coalesce(sum(case when u.type = 'project_studio'
                          then u.prompt_tokens + u.completion_tokens end), 0)::int as project_studio
      from daily_dates d
      left join public.usage u
        on u.date = d.date and u.user_id = p_user_id
      group by d.date
    )
  select json_build_object(
    -- Today across both types (the "Today" card on the Analytics page).
    'today_tokens', coalesce((
      select sum(prompt_tokens + completion_tokens)::int
      from public.usage
      where user_id = p_user_id and date = current_date
    ), 0),

    -- Totals over the window, keyed by type. `coalesce` keeps the JSON
    -- shape stable when the user has no rows of a given type yet.
    'totals', coalesce((
      select json_object_agg(
        type,
        json_build_object(
          'prompt',     prompt,
          'completion', completion,
          'tokens',     prompt + completion,
          'messages',   messages
        )
      )
      from by_type
    ), '{}'::json),

    -- Distinct dates with non-zero activity (drives the "Active days" card).
    'active_days', (
      select count(distinct date)::int
      from public.usage, v_range
      where user_id = p_user_id
        and date >= v_range.since
        and (prompt_tokens + completion_tokens) > 0
    ),

    -- Daily series (zero-padded for the chart).
    'daily', coalesce((
      select json_agg(
        json_build_object(
          'date',           date,
          'ask_rover',      ask_rover,
          'project_studio', project_studio
        ) order by date
      )
      from daily_tokens
    ), '[]'::json)
  );
$$;

-- Only the backend (service_role) calls this — same IDOR defense as the
-- other usage RPCs. The backend always passes the JWT-derived user_id.
revoke all on function public.get_usage_summary(uuid, int) from public;
grant execute on function public.get_usage_summary(uuid, int) to service_role;
