-- Next occurrence after today (decided 20/12/2026): a daily task due on 15/12 and completed on 20/12
-- continues on 21/12, not on 16/12 (which would be overdue at once). Skipped days are not counted
-- towards max_count; only created occurrences are.

-- BR-13, BR-15: creates the occurrence after p_id, with the same fields, the same local times and
-- the sub-tasks unticked. The new due day is the first day of the rule after the owner's today, so
-- completing a task late does not create one that is overdue already (decided 20/12/2026).
-- Returns null when the series has ended or a later occurrence exists already (re-ticking a task
-- that was unticked must not create a second one).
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
  v_today date;
  v_next date;
  v_new uuid;
begin
  select * into t from public.tasks where id = p_id;
  if t.series_id is null then
    return null;
  end if;
  select * into r from public.recurrences where id = t.series_id for update;
  select time_zone into v_tz from public.users where id = t.owner_id;
  v_today := (now() at time zone v_tz)::date;
  v_next := private.next_due_date(r.repeat_type, r.anchor_date, t.due_date);
  while v_next <= v_today loop
    v_next := private.next_due_date(r.repeat_type, r.anchor_date, v_next);
  end loop;
  if (r.end_date is not null and v_next > r.end_date)
     or (r.max_count is not null and r.occurrence_count >= r.max_count)
     or exists (select 1 from public.tasks where series_id = r.id and due_date >= v_next) then
    return null;
  end if;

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
