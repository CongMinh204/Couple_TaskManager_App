-- Habits and their daily checks (SDD 2.7.10, 2.7.11; UC-26–UC-32; BR-27–BR-31).
--
-- Habits are written directly under RLS, like labels. Checks go through check_in_habit(), so that taps on
-- two devices add up and only a day from the start date to the owner's today gets one.
-- There are no cached streaks (SDD 2.7.10): a stored one would still show after a missed day.

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  icon text not null check (icon in ('droplet', 'book', 'moon', 'sparkle', 'flame', 'cup', 'sun', 'timer', 'history', 'habits', 'check', 'calendar')),
  -- Keys of the current palette, as for labels.
  color text not null check (color in ('accent', 'accent-2', 'ink', 'muted')),
  -- 1 = Monday … 7 = Sunday. The other days do not break the streak (BR-29).
  weekdays smallint[] not null check (cardinality(weekdays) between 1 and 7 and weekdays <@ '{1,2,3,4,5,6,7}'::smallint[]),
  daily_target smallint not null check (daily_target between 1 and 999),
  unit text check (char_length(btrim(unit)) between 1 and 20),
  -- In the owner's time zone. Sending the reminder comes with M6.
  reminder_time time,
  start_date date not null,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index habits_owner_idx on public.habits (owner_id, created_at);

-- A day without checks has no row.
create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null,
  owner_id uuid not null,
  log_date date not null,
  -- May exceed the target, for example 10/8 (BR-27).
  count smallint not null check (count between 1 and 999),
  unique (habit_id, log_date),
  foreign key (habit_id, owner_id) references public.habits (id, owner_id) on delete cascade
);

alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;

create policy habits_select on public.habits for select to authenticated
  using (owner_id = (select auth.uid()) or owner_id = (select private.partner_id()));
create policy habits_insert_own on public.habits for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy habits_update_own on public.habits for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy habits_delete_own on public.habits for delete to authenticated
  using (owner_id = (select auth.uid()));
create policy habit_logs_select on public.habit_logs for select to authenticated
  using (owner_id = (select auth.uid()) or owner_id = (select private.partner_id()));

grant select, delete on public.habits to authenticated;
grant insert (name, icon, color, weekdays, daily_target, unit, reminder_time, start_date) on public.habits to authenticated;
grant update (name, icon, color, weekdays, daily_target, unit, reminder_time, start_date, is_archived) on public.habits to authenticated;
grant select on public.habit_logs to authenticated;

-- Each habit with its checks per day, {"2026-12-12": 5}. The streaks need the whole history, and the API
-- returns at most 1000 rows per request: this is one row per habit.
create view public.habit_history with (security_invoker = true) as
  select h.*, coalesce(
    (select jsonb_object_agg(to_char(l.log_date, 'YYYY-MM-DD'), l.count) from public.habit_logs l where l.habit_id = h.id),
    '{}'
  ) as logs
  from public.habits h;
grant select on public.habit_history to authenticated;

-- UC-28, UC-30: adds checks to a day; a negative number takes them back. An archived habit is restored first.
create or replace function public.check_in_habit(p_id uuid, p_date date, p_delta integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  h public.habits;
  v_today date;
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  -- A second device waits here and then adds to the new count.
  select * into h from public.habits where id = p_id and owner_id = auth.uid() for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  select (now() at time zone time_zone)::date into v_today from public.users where id = h.owner_id;
  if h.is_archived or p_date < h.start_date or p_date > v_today then
    return jsonb_build_object('status', 'refused');
  end if;

  select l.count into v_count from public.habit_logs l where l.habit_id = p_id and l.log_date = p_date;
  v_count := least(coalesce(v_count, 0) + p_delta, 999);
  if v_count > 0 then
    insert into public.habit_logs (habit_id, owner_id, log_date, count) values (p_id, h.owner_id, p_date, v_count)
    on conflict (habit_id, log_date) do update set count = excluded.count;
  else
    delete from public.habit_logs where habit_id = p_id and log_date = p_date;
  end if;
  return jsonb_build_object('status', 'ok');
end;
$$;

revoke all on function public.check_in_habit(uuid, date, integer) from public, anon;
grant execute on function public.check_in_habit(uuid, date, integer) to authenticated;
