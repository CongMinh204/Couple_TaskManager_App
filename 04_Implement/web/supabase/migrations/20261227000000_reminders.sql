-- Reminders and time-up notices (SDD 2.3, 2.7.3, 2.7.8, 3.5; UC-18–UC-20, UC-22; BR-20–BR-24).
--
-- There is no queue. What has to be sent is worked out every ten seconds from the tasks, the habits and the running
-- sessions, so a changed task, another time zone or another hour in Settings never leaves an old reminder behind
-- (BR-08, BR-21, BR-22). Only what was sent is written down, so that nothing is sent twice.

-- Devices -----------------------------------------------------------------------

-- One row per browser that gets reminders. Whoever has the endpoint and the keys can send to it.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 1 and 1000),
  p256dh text not null check (char_length(p256dh) between 1 and 200),
  auth text not null check (char_length(auth) between 1 and 100),
  -- The last time that the device said it is there.
  updated_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
create policy push_subscriptions_select_own on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));
grant select on public.push_subscriptions to authenticated;

-- UC-18. A device belongs to whoever is signed in on it: someone else who had it gets nothing there any more. Ten per
-- person are kept, because a browser whose data was cleared leaves one behind that nobody can turn off.
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, updated_at = now();
  delete from public.push_subscriptions where id in (
    select id from public.push_subscriptions
    where user_id = auth.uid()
    order by endpoint = p_endpoint desc, updated_at desc
    offset 10
  );
end;
$$;

-- UC-18, UC-02: this device gets nothing any more.
create or replace function public.delete_push_subscription(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;

revoke all on function public.save_push_subscription(text, text, text), public.delete_push_subscription(text)
  from public, anon;
grant execute on function public.save_push_subscription(text, text, text), public.delete_push_subscription(text)
  to authenticated;

-- What is due ---------------------------------------------------------------------

-- Whether the rule of a series comes to p_day after p_due, the day of its latest task (see next_due_date).
create or replace function private.is_later_day(p_type public.repeat_type, p_anchor date, p_due date, p_day date)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_day > p_due and case p_type
    when 'daily' then true
    when 'weekly' then (p_day - p_due) % 7 = 0
    else date_trunc('month', p_day::timestamp) > date_trunc('month', p_due::timestamp)
      and p_day = private.next_due_date(p_type, p_anchor, date_trunc('month', p_day::timestamp)::date - 1)
  end;
$$;

-- What people with a device should get at p_now: its time came in the last ten minutes. An item is a task, a habit or
-- a session; day and starts_at are what the reminder is about.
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
    -- UC-22. An open app saves its session at the end: if it still runs five seconds later, none is open.
    select s.id, p.id, s.started_at, null, null, s.ends_at + interval '5 seconds'
    from person p
    join public.timer_sessions s on s.owner_id = p.id and s.status = 'running' and s.paused_at is null
  )
  select id, owner_id, remind_at, day, starts_at
  from reminder
  where remind_at > p_now - interval '10 minutes'
    and remind_at <= p_now
    -- A task that starts in five minutes, to be reminded of fifteen minutes before, was typed just now.
    and set_at <= remind_at;
$$;

-- Sending ---------------------------------------------------------------------------

create table private.sent_reminders (
  item_id uuid not null,
  remind_at timestamptz not null,
  -- When a sender took it. If it does not say within a minute that it was sent, another one tries.
  taken_at timestamptz not null default now(),
  sent_at timestamptz,
  primary key (item_id, remind_at)
);

-- Gives a sender what is due, with all that the message needs, and to nobody else.
create or replace function public.take_due_reminders()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  with due as materialized (
    select * from private.due_reminders(now())
  ),
  taken as (
    insert into private.sent_reminders as s (item_id, remind_at)
    select distinct item_id, remind_at from due
    on conflict (item_id, remind_at) do update set taken_at = now()
      where s.sent_at is null and s.taken_at < now() - interval '1 minute'
    returning item_id, remind_at
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', d.item_id,
    'remind_at', d.remind_at,
    'day', d.day,
    'starts_at', to_char(d.starts_at at time zone u.time_zone, 'HH24:MI'),
    'language', o.language,
    'devices', (
      select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth))
      from public.push_subscriptions p where p.user_id = d.owner_id
    ),
    'task', case when t.id is not null then
      jsonb_build_object('title', t.title, 'is_private', t.is_private, 'lead_minutes', t.lead_minutes) end,
    'habit', case when h.id is not null then
      jsonb_build_object('name', h.name, 'unit', h.unit, 'weekdays', h.weekdays, 'daily_target', h.daily_target,
        'start_date', h.start_date, 'logs', h.logs) end,
    'session', case when s.id is not null then
      jsonb_build_object('session_type', s.session_type, 'duration_minutes', s.duration_minutes) end
  )), '[]'::jsonb)
  from taken
  join due d using (item_id, remind_at)
  join public.users u on u.id = d.owner_id
  join public.settings o on o.user_id = d.owner_id
  left join public.timer_sessions s on s.id = d.item_id
  left join public.tasks t on t.id = coalesce(s.task_id, d.item_id)
  left join public.habit_history h on h.id = d.item_id;
$$;

-- p_sent: items that reached a device. p_gone: devices that are no more (BR-23).
create or replace function public.finish_reminders(p_sent uuid[], p_gone text[])
returns void
language sql
security definer
set search_path = ''
as $$
  update private.sent_reminders set sent_at = now() where item_id = any (p_sent) and sent_at is null;
  update public.timer_sessions set notified_at = now() where id = any (p_sent);
  delete from public.push_subscriptions where endpoint = any (p_gone);
  delete from private.sent_reminders where remind_at < now() - interval '1 day';
$$;

revoke all on function public.take_due_reminders(), public.finish_reminders(uuid[], text[])
  from public, anon, authenticated;
grant execute on function public.take_due_reminders(), public.finish_reminders(uuid[], text[]) to service_role;

-- The job -----------------------------------------------------------------------------

-- Whether there is something that nobody has sent or is sending.
create or replace function private.has_due_reminders()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from private.due_reminders(now()) d
    where not exists (
      select 1 from private.sent_reminders s
      where s.item_id = d.item_id and s.remind_at = d.remind_at
        and (s.sent_at is not null or s.taken_at >= now() - interval '1 minute')
    )
  );
$$;

-- Calls the app only when it has something to send. Without the two secrets (see job_scheduler) it calls nobody.
create or replace function private.call_dispatch()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  -- An app that opens within an hour still tells the end of a session, and saves it. Later it goes into the history.
  perform private.complete_timer_session(id) from public.timer_sessions
  where status = 'running' and paused_at is null and ends_at <= now() - interval '1 hour';

  if not private.has_due_reminders() then
    return;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'dispatch_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'job_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_secret
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 25000
  );
end;
$$;

revoke all on function private.is_later_day(public.repeat_type, date, date, date),
  private.due_reminders(timestamptz), private.has_due_reminders(), private.call_dispatch()
  from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname in ('dispatch-every-minute', 'dispatch');
select cron.schedule('dispatch', '10 seconds', 'select private.call_dispatch()');
