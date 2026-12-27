-- UC-22. The end of a session is sent also when an open app has saved it (README, P6).
create or replace function private.due_reminders(p_now timestamptz)
returns table (item_id uuid, owner_id uuid, remind_at timestamptz, day date, starts_at timestamptz)
language sql
stable
set search_path = ''
as $$
  with person as (
    select u.id, u.time_zone, s.all_day_reminder_time, (p_now at time zone u.time_zone)::date as today
    from public.users u
    join public.settings s on s.user_id = u.id
    where exists (select 1 from public.push_subscriptions where user_id = u.id)
  ),
  -- UC-19. A task has its own day. While nobody has ticked or skipped the latest one of a series, there is no task yet
  -- for the days after it: they are reminded of all the same.
  task_day as (
    select t.id, t.owner_id, p.time_zone, p.all_day_reminder_time, t.lead_minutes, t.updated_at, d.day, d.starts_at
    from person p
    join public.tasks t on t.owner_id = p.id and t.status = 'todo' and t.lead_minutes is not null
    cross join lateral (
      select t.due_date as day, t.start_at as starts_at
      union all
      select n.day, private.local_ts(n.day, (t.start_at at time zone p.time_zone)::time, p.time_zone)
      from public.recurrences r
      cross join lateral (values (p.today - 1), (p.today), (p.today + 1)) as n (day)
      where r.id = t.series_id
        and private.is_later_day(r.repeat_type, r.anchor_date, t.due_date, n.day)
        and (r.end_date is null or n.day <= r.end_date)
        and (r.max_count is null or r.occurrence_count < r.max_count)
        and not exists (select 1 from public.tasks later where later.series_id = r.id and later.due_date > t.due_date)
    ) d
  ),
  reminder as (
    -- BR-21: all-day tasks at the hour of Settings, on the day or the day before.
    select id, owner_id, updated_at as set_at, day, starts_at,
      case when starts_at is null
        then private.local_ts(day - (lead_minutes = 1440)::integer, all_day_reminder_time, time_zone)
        else starts_at - make_interval(mins => lead_minutes) end as remind_at
    from task_day
    union all
    -- Habits, on their weekdays and while the day is not done.
    select h.id, p.id, h.created_at, n.day, null, private.local_ts(n.day, h.reminder_time, p.time_zone)
    from person p
    join public.habits h on h.owner_id = p.id and h.reminder_time is not null and not h.is_archived
    cross join lateral (values (p.today - 1), (p.today)) as n (day)
    where n.day >= h.start_date
      and extract(isodow from n.day) = any (h.weekdays)
      and not exists (
        select 1 from public.habit_logs l where l.habit_id = h.id and l.log_date = n.day and l.count >= h.daily_target
      )
    union all
    -- UC-22. Every device of the owner is told when a session ends. An app that was open has saved it by then, and it
    -- may be open on another device than the one in the pocket. A session stopped early or paused does not end.
    select s.id, p.id, s.started_at, null, null, s.ends_at
    from person p
    join public.timer_sessions s on s.owner_id = p.id
      and (s.status = 'running' and s.paused_at is null or s.status = 'completed')
  )
  select id, owner_id, remind_at, day, starts_at
  from reminder
  where remind_at > p_now - interval '10 minutes'
    and remind_at <= p_now
    -- A task that starts in five minutes, to be reminded of fifteen minutes before, was typed just now.
    and set_at <= remind_at;
$$;
