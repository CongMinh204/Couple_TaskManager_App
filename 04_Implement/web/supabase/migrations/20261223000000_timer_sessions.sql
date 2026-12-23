-- Timer: focus and break sessions (SDD 2.7.9; UC-21, UC-22, UC-24, UC-25; BR-24–BR-26).
--
-- Rows are written only through the functions below, so a person has at most one running session and
-- the time of a completed one is added to its task exactly once.

create type public.session_type as enum ('focus', 'short_break', 'long_break', 'custom');
create type public.session_status as enum ('running', 'completed', 'stopped');

create table public.timer_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  -- A deleted task leaves its sessions in the history.
  task_id uuid references public.tasks (id) on delete set null,
  session_type public.session_type not null,
  duration_minutes smallint not null check (duration_minutes between 1 and 180),
  started_at timestamptz not null default now(),
  -- The time left is always ends_at minus now (BR-24). While paused it is ends_at minus paused_at,
  -- and resuming moves ends_at by the length of the pause.
  ends_at timestamptz not null,
  paused_at timestamptz,
  status public.session_status not null default 'running',
  completed_at timestamptz,
  notified_at timestamptz,
  check (ends_at > started_at),
  check (paused_at is null or status = 'running'),
  check ((status = 'running') = (completed_at is null))
);
create unique index timer_sessions_running_key on public.timer_sessions (owner_id) where status = 'running';
create index timer_sessions_due_idx on public.timer_sessions (ends_at) where status = 'running';
create index timer_sessions_owner_started_idx on public.timer_sessions (owner_id, started_at);
create index timer_sessions_task_idx on public.timer_sessions (task_id) where task_id is not null;

alter table public.timer_sessions enable row level security;

-- The partner sees the history only (BR-04). A session on a private task has no name there, because
-- tasks_select does not return that task (SDD 3.6.2, OI-06).
create policy timer_sessions_select on public.timer_sessions for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (owner_id = (select private.partner_id()) and status = 'completed')
  );
grant select on public.timer_sessions to authenticated;

-- Seconds a session adds to its task: breaks add nothing.
create or replace function private.focus_seconds(s public.timer_sessions)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when s.session_type in ('focus', 'custom') then s.duration_minutes * 60 else 0 end;
$$;

-- BR-26: saves an ended session once and adds its time to the task. Also for the job of UC-22.
create or replace function private.complete_timer_session(p_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  s public.timer_sessions;
begin
  update public.timer_sessions set status = 'completed', completed_at = ends_at
  where id = p_id and status = 'running'
  returning * into s;
  if found and s.task_id is not null then
    update public.tasks set focus_seconds = focus_seconds + private.focus_seconds(s) where id = s.task_id;
  end if;
end;
$$;

-- UC-21. A session that has already ended is saved first; one that is still running is stopped (SDD 4.2.11).
create or replace function public.start_timer_session(p_type public.session_type, p_minutes integer, p_task_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  -- Two devices starting at the same moment wait for each other.
  perform 1 from public.users where id = v_user for update;
  if p_task_id is not null and not exists (select 1 from public.tasks where id = p_task_id and owner_id = v_user) then
    return jsonb_build_object('status', 'not_found');
  end if;

  perform private.complete_timer_session(id) from public.timer_sessions
  where owner_id = v_user and status = 'running' and paused_at is null and ends_at <= now();
  update public.timer_sessions set status = 'stopped', completed_at = now(), paused_at = null
  where owner_id = v_user and status = 'running';

  insert into public.timer_sessions (owner_id, task_id, session_type, duration_minutes, ends_at)
  values (v_user, p_task_id, p_type, p_minutes, now() + make_interval(mins => p_minutes))
  returning id into v_id;
  return jsonb_build_object('status', 'ok', 'id', v_id);
end;
$$;

-- Pause, resume, stop, complete (UC-21, UC-22) and delete (UC-25). An action that no longer applies, for
-- example because another device was faster, changes nothing: the caller reads the current state after it.
create or replace function public.change_timer_session(p_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.timer_sessions;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into s from public.timer_sessions where id = p_id and owner_id = auth.uid() for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if p_action = 'delete' then
    delete from public.timer_sessions where id = p_id;
    -- "No longer counted": its time leaves the task as well.
    if s.status = 'completed' and s.task_id is not null then
      update public.tasks set focus_seconds = greatest(0, focus_seconds - private.focus_seconds(s)) where id = s.task_id;
    end if;
  elsif s.status = 'running' then
    if s.paused_at is null and s.ends_at <= now() + interval '1 second' then
      -- The end was reached, whatever was tapped after it.
      perform private.complete_timer_session(p_id);
    elsif p_action = 'pause' and s.paused_at is null then
      update public.timer_sessions set paused_at = now() where id = p_id;
    elsif p_action = 'resume' and s.paused_at is not null then
      update public.timer_sessions set ends_at = ends_at + (now() - paused_at), paused_at = null where id = p_id;
    elsif p_action = 'stop' then
      update public.timer_sessions set status = 'stopped', completed_at = now(), paused_at = null where id = p_id;
    end if;
  end if;
  return jsonb_build_object('status', 'ok');
end;
$$;

revoke all on function public.start_timer_session(public.session_type, integer, uuid),
  public.change_timer_session(uuid, text) from public, anon;
grant execute on function public.start_timer_session(public.session_type, integer, uuid),
  public.change_timer_session(uuid, text) to authenticated;
revoke all on function private.focus_seconds(public.timer_sessions), private.complete_timer_session(uuid)
  from public, anon, authenticated;
