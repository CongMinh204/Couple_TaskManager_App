-- M3: labels, recurring series, tasks and sub-tasks (SDD 2.7.4–2.7.7).
--
-- Reads go through RLS: own rows, plus the partner's rows except private tasks (BR-04, BR-05).
-- Labels are written directly under RLS. Tasks, series and sub-tasks are written only through the
-- SECURITY DEFINER functions below, so a series, its occurrences and their sub-tasks always change
-- in one transaction and the recurrence rules (BR-13–BR-19) live in exactly one place.

create type public.task_priority as enum ('high', 'medium', 'low');
create type public.task_status as enum ('todo', 'done');
create type public.repeat_type as enum ('daily', 'weekly', 'monthly');

-- Tables -------------------------------------------------------------------

create table public.labels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  color text not null check (char_length(color) between 1 and 20),
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);
create unique index labels_owner_name_key on public.labels (owner_id, lower(btrim(name)));

create table public.recurrences (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  repeat_type public.repeat_type not null,
  anchor_date date not null,
  end_date date,
  max_count integer check (max_count between 1 and 999),
  occurrence_count integer not null default 1 check (occurrence_count >= 1),
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  -- A series ends on a date or after a number of times, not both (SC-05 field 9).
  check (end_date is null or max_count is null),
  check (end_date is null or end_date >= anchor_date)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  series_id uuid,
  label_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  notes text check (char_length(notes) <= 2000),
  due_date date not null,
  is_all_day boolean not null default true,
  start_at timestamptz,
  end_at timestamptz,
  lead_minutes integer check (lead_minutes in (0, 5, 15, 30, 60, 1440)),
  priority public.task_priority not null default 'medium',
  status public.task_status not null default 'todo',
  is_private boolean not null default false,
  completed_at timestamptz,
  is_on_time boolean,
  focus_seconds integer not null default 0 check (focus_seconds >= 0),
  search_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A label or series of the same owner only; removing it keeps the task (D4).
  foreign key (label_id, owner_id) references public.labels (id, owner_id) on delete set null (label_id),
  foreign key (series_id, owner_id) references public.recurrences (id, owner_id) on delete set null (series_id),
  -- BR-12: all-day, or a start and an end after it.
  check (
    (is_all_day and start_at is null and end_at is null)
    or (not is_all_day and start_at is not null and end_at > start_at)
  ),
  check ((status = 'done') = (completed_at is not null)),
  check (status = 'done' or is_on_time is null)
);
create index tasks_owner_due_idx on public.tasks (owner_id, due_date);
create index tasks_series_idx on public.tasks (series_id) where series_id is not null;
create index tasks_label_idx on public.tasks (label_id) where label_id is not null;

create table public.subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  is_done boolean not null default false,
  position smallint not null default 0
);
create index subtasks_task_idx on public.subtasks (task_id, position);

-- Row level security -------------------------------------------------------

alter table public.labels enable row level security;
alter table public.recurrences enable row level security;
alter table public.tasks enable row level security;
alter table public.subtasks enable row level security;

create policy labels_select on public.labels for select to authenticated
  using (owner_id = (select auth.uid()) or owner_id = (select private.partner_id()));
create policy labels_insert_own on public.labels for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy labels_update_own on public.labels for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy labels_delete_own on public.labels for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy recurrences_select on public.recurrences for select to authenticated
  using (owner_id = (select auth.uid()) or owner_id = (select private.partner_id()));

-- BR-05: the partner never receives a private task, not even its existence.
create policy tasks_select on public.tasks for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (owner_id = (select private.partner_id()) and not is_private)
  );

-- Same rule as the parent task; the subquery is itself filtered by tasks_select.
create policy subtasks_select on public.subtasks for select to authenticated
  using (exists (select 1 from public.tasks t where t.id = task_id));

grant select on public.labels, public.recurrences, public.tasks, public.subtasks to authenticated;
grant insert (name, color) on public.labels to authenticated;
grant update (name, color) on public.labels to authenticated;
grant delete on public.labels to authenticated;

-- Helpers ------------------------------------------------------------------

-- The owner's local date and time as an instant.
create or replace function private.local_ts(p_date date, p_time time, p_tz text)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select (p_date + p_time) at time zone p_tz;
$$;

-- SDD 5.2.1: daily +1, weekly +7, monthly on the anchor's day or the last day of a shorter month (BR-14).
create or replace function private.next_due_date(p_type public.repeat_type, p_anchor date, p_current date)
returns date
language sql
immutable
set search_path = ''
as $$
  select case p_type
    when 'daily' then p_current + 1
    when 'weekly' then p_current + 7
    else (
      select make_date(
        extract(year from m)::int,
        extract(month from m)::int,
        least(extract(day from p_anchor)::int, extract(day from m + interval '1 month - 1 day')::int)
      )
      from (select date_trunc('month', p_current::timestamp) + interval '1 month' as m) as next_month
    )
  end;
$$;

-- Replaces a task's checklist with p_items: [{id?, title, is_done}], kept in array order.
-- Items whose id belongs to another task are ignored.
create or replace function private.replace_subtasks(p_task uuid, p_items jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    return;
  end if;
  delete from public.subtasks s
  where s.task_id = p_task
    and not exists (
      select 1 from jsonb_array_elements(p_items) e where e ->> 'id' = s.id::text
    );
  insert into public.subtasks (id, task_id, title, is_done, position)
  select coalesce((e ->> 'id')::uuid, gen_random_uuid()), p_task, btrim(e ->> 'title'),
         coalesce((e ->> 'is_done')::boolean, false), (i - 1)::smallint
  from jsonb_array_elements(p_items) with ordinality as x (e, i)
  on conflict (id) do update
    set title = excluded.title, is_done = excluded.is_done, position = excluded.position
    where public.subtasks.task_id = p_task;
end;
$$;

-- BR-13, BR-15: creates the occurrence after p_id, with the same fields, the same local times and
-- the sub-tasks unticked. Returns null when the series has ended or a later occurrence exists
-- already (re-ticking a task that was unticked must not create a second one).
create or replace function private.spawn_next(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.tasks;
  r public.recurrences;
  v_tz text;
  v_next date;
  v_new uuid;
begin
  select * into t from public.tasks where id = p_id;
  if t.series_id is null then
    return null;
  end if;
  select * into r from public.recurrences where id = t.series_id for update;
  v_next := private.next_due_date(r.repeat_type, r.anchor_date, t.due_date);
  if (r.end_date is not null and v_next > r.end_date)
     or (r.max_count is not null and r.occurrence_count >= r.max_count)
     or exists (select 1 from public.tasks where series_id = r.id and due_date >= v_next) then
    return null;
  end if;

  select time_zone into v_tz from public.users where id = t.owner_id;
  insert into public.tasks (
    owner_id, series_id, label_id, title, notes, due_date, is_all_day, start_at, end_at,
    lead_minutes, priority, is_private
  ) values (
    t.owner_id, t.series_id, t.label_id, t.title, t.notes, v_next, t.is_all_day,
    case when t.is_all_day then null else private.local_ts(v_next, (t.start_at at time zone v_tz)::time, v_tz) end,
    case when t.is_all_day then null
      else private.local_ts(v_next, (t.start_at at time zone v_tz)::time, v_tz) + (t.end_at - t.start_at) end,
    t.lead_minutes, t.priority, t.is_private
  )
  returning id into v_new;

  insert into public.subtasks (task_id, title, is_done, position)
  select v_new, title, false, position from public.subtasks where task_id = t.id;
  update public.recurrences set occurrence_count = occurrence_count + 1 where id = r.id;
  return v_new;
end;
$$;

-- Public functions ---------------------------------------------------------
-- p uses snake_case keys: title, notes, due_date, is_all_day, start_time, end_time ('HH:MM' in the
-- owner's zone), lead_minutes, priority, label_id, is_private, subtasks, recurrence
-- ({repeat_type, end_date, max_count} or null). They return jsonb {status: ok|not_found, ...}.

-- UC-05.
create or replace function public.create_task(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_tz text;
  v_due date := (p ->> 'due_date')::date;
  v_all boolean := coalesce((p ->> 'is_all_day')::boolean, true);
  v_series uuid;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select time_zone into v_tz from public.users where id = v_user;

  if jsonb_typeof(p -> 'recurrence') = 'object' then
    insert into public.recurrences (owner_id, repeat_type, anchor_date, end_date, max_count)
    values (
      v_user, (p -> 'recurrence' ->> 'repeat_type')::public.repeat_type, v_due,
      (p -> 'recurrence' ->> 'end_date')::date, (p -> 'recurrence' ->> 'max_count')::int
    )
    returning id into v_series;
  end if;

  insert into public.tasks (
    owner_id, series_id, label_id, title, notes, due_date, is_all_day, start_at, end_at,
    lead_minutes, priority, is_private
  ) values (
    v_user, v_series, (p ->> 'label_id')::uuid, btrim(p ->> 'title'), nullif(btrim(p ->> 'notes'), ''),
    v_due, v_all,
    case when v_all then null else private.local_ts(v_due, (p ->> 'start_time')::time, v_tz) end,
    case when v_all then null else private.local_ts(v_due, (p ->> 'end_time')::time, v_tz) end,
    (p ->> 'lead_minutes')::int,
    coalesce((p ->> 'priority')::public.task_priority, 'medium'),
    coalesce((p ->> 'is_private')::boolean, false)
  )
  returning id into v_id;

  perform private.replace_subtasks(v_id, p -> 'subtasks');
  return jsonb_build_object('status', 'ok', 'id', v_id);
end;
$$;

-- UC-06. Keys missing from p keep their value. p_scope 'series' also applies the changes (all but
-- the date and the sub-tasks) to every other not-done occurrence of the series.
create or replace function public.update_task(p_id uuid, p jsonb, p_scope text default 'this')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.tasks;
  v_tz text;
  v_due date;
  v_all boolean;
  v_start time;
  v_end time;
  v_series uuid;
  v_rec jsonb := p -> 'recurrence';
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into t from public.tasks where id = p_id and owner_id = auth.uid() for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  select time_zone into v_tz from public.users where id = t.owner_id;

  v_due := coalesce((p ->> 'due_date')::date, t.due_date);
  v_all := coalesce((p ->> 'is_all_day')::boolean, t.is_all_day);
  v_start := case when p ? 'start_time' then (p ->> 'start_time')::time else (t.start_at at time zone v_tz)::time end;
  v_end := case when p ? 'end_time' then (p ->> 'end_time')::time else (t.end_at at time zone v_tz)::time end;
  v_series := t.series_id;

  if p ? 'recurrence' then
    if jsonb_typeof(v_rec) = 'object' then
      if v_series is null then
        insert into public.recurrences (owner_id, repeat_type, anchor_date, end_date, max_count)
        values (t.owner_id, (v_rec ->> 'repeat_type')::public.repeat_type, v_due,
                (v_rec ->> 'end_date')::date, (v_rec ->> 'max_count')::int)
        returning id into v_series;
      else
        update public.recurrences r
        set anchor_date = case
              when r.repeat_type <> (v_rec ->> 'repeat_type')::public.repeat_type or v_due <> t.due_date then v_due
              else r.anchor_date end,
            repeat_type = (v_rec ->> 'repeat_type')::public.repeat_type,
            end_date = (v_rec ->> 'end_date')::date,
            max_count = (v_rec ->> 'max_count')::int
        where r.id = v_series;
      end if;
    elsif v_series is not null then
      -- Stop repeating: this occurrence, or the whole series, leaves it.
      if p_scope = 'series' then
        update public.tasks set series_id = null, updated_at = now()
        where series_id = v_series and status = 'todo' and id <> p_id;
      end if;
      v_series := null;
    end if;
  end if;

  update public.tasks set
    series_id = v_series,
    title = coalesce(btrim(p ->> 'title'), title),
    notes = case when p ? 'notes' then nullif(btrim(p ->> 'notes'), '') else notes end,
    due_date = v_due,
    is_all_day = v_all,
    start_at = case when v_all then null else private.local_ts(v_due, v_start, v_tz) end,
    end_at = case when v_all then null else private.local_ts(v_due, v_end, v_tz) end,
    lead_minutes = case when p ? 'lead_minutes' then (p ->> 'lead_minutes')::int else lead_minutes end,
    priority = coalesce((p ->> 'priority')::public.task_priority, priority),
    label_id = case when p ? 'label_id' then (p ->> 'label_id')::uuid else label_id end,
    is_private = coalesce((p ->> 'is_private')::boolean, is_private),
    updated_at = now()
  where id = p_id;

  if p_scope = 'series' and v_series is not null then
    update public.tasks o set
      title = coalesce(btrim(p ->> 'title'), o.title),
      notes = case when p ? 'notes' then nullif(btrim(p ->> 'notes'), '') else o.notes end,
      is_all_day = v_all,
      start_at = case when v_all then null else private.local_ts(o.due_date, v_start, v_tz) end,
      end_at = case when v_all then null else private.local_ts(o.due_date, v_end, v_tz) end,
      lead_minutes = case when p ? 'lead_minutes' then (p ->> 'lead_minutes')::int else o.lead_minutes end,
      priority = coalesce((p ->> 'priority')::public.task_priority, o.priority),
      label_id = case when p ? 'label_id' then (p ->> 'label_id')::uuid else o.label_id end,
      is_private = coalesce((p ->> 'is_private')::boolean, o.is_private),
      updated_at = now()
    where o.series_id = v_series and o.status = 'todo' and o.id <> p_id;
  end if;

  if p ? 'subtasks' then
    perform private.replace_subtasks(p_id, p -> 'subtasks');
  end if;
  delete from public.recurrences r
  where r.id = t.series_id and not exists (select 1 from public.tasks where series_id = r.id);
  return jsonb_build_object('status', 'ok', 'id', p_id);
end;
$$;

-- UC-07: Done, completion time and on-time flag (BR-19), then the next occurrence (BR-13).
create or replace function public.complete_task(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.tasks;
  v_tz text;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into t from public.tasks where id = p_id and owner_id = auth.uid() for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if t.status = 'done' then
    return jsonb_build_object('status', 'ok', 'next_id', null);
  end if;
  select time_zone into v_tz from public.users where id = t.owner_id;
  update public.tasks
  set status = 'done', completed_at = now(), is_on_time = (now() at time zone v_tz)::date <= t.due_date,
      updated_at = now()
  where id = p_id;
  return jsonb_build_object('status', 'ok', 'next_id', private.spawn_next(p_id));
end;
$$;

-- UC-07 1a: back to Todo. An occurrence already created for the series is kept.
create or replace function public.uncomplete_task(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  update public.tasks
  set status = 'todo', completed_at = null, is_on_time = null, updated_at = now()
  where id = p_id and owner_id = auth.uid();
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- UC-08, BR-18. 'this' on a not-done occurrence skips it: the series goes on with the next one.
-- 'series' deletes this task and every not-done occurrence; done ones stay for the statistics.
create or replace function public.delete_task(p_id uuid, p_scope text default 'this')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.tasks;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into t from public.tasks where id = p_id and owner_id = auth.uid() for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if p_scope = 'series' and t.series_id is not null then
    delete from public.tasks where series_id = t.series_id and (status = 'todo' or id = p_id);
  else
    if t.series_id is not null and t.status = 'todo' then
      perform private.spawn_next(p_id);
    end if;
    delete from public.tasks where id = p_id;
  end if;
  delete from public.recurrences r
  where r.id = t.series_id and not exists (select 1 from public.tasks where series_id = r.id);
  return jsonb_build_object('status', 'ok');
end;
$$;

-- UC-10: never completes the parent (BR-16).
create or replace function public.toggle_subtask(p_subtask_id uuid, p_done boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task uuid;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  update public.subtasks s set is_done = p_done
  from public.tasks t
  where s.id = p_subtask_id and t.id = s.task_id and t.owner_id = auth.uid()
  returning s.task_id into v_task;
  if v_task is null then
    return jsonb_build_object('status', 'not_found');
  end if;
  return jsonb_build_object('status', 'ok', 'task_id', v_task);
end;
$$;

revoke all on function public.create_task(jsonb), public.update_task(uuid, jsonb, text),
  public.complete_task(uuid), public.uncomplete_task(uuid), public.delete_task(uuid, text),
  public.toggle_subtask(uuid, boolean) from public, anon;
grant execute on function public.create_task(jsonb), public.update_task(uuid, jsonb, text),
  public.complete_task(uuid), public.uncomplete_task(uuid), public.delete_task(uuid, text),
  public.toggle_subtask(uuid, boolean) to authenticated;
revoke all on function private.local_ts(date, time, text), private.next_due_date(public.repeat_type, date, date),
  private.replace_subtasks(uuid, jsonb), private.spawn_next(uuid) from public, anon, authenticated;
