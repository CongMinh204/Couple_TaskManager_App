-- "Học cùng": a focus session of both at once (README, "Added 02/01/2027"; UC-21, UC-22; BR-04, BR-05, BR-24 to BR-26).
--
-- Each of the two keeps a session of their own in timer_sessions, with their own task. So the history, the statistics
-- and the notice at the end need to know nothing of this. What makes the two sessions one is a single row per couple
-- here: who asked, which two sessions they are, and what one has to be told about the other.
--
-- Only adds a column, a table and functions, so a version of the app that does not know them keeps working.

-- Who comes into a session later is counted from then on: duration_minutes has what was left of it. This is the length
-- of the whole session, for the ring.
alter table public.timer_sessions
  add column full_minutes smallint,
  add check (full_minutes between duration_minutes and 180);

-- asking: the guest has not answered. joined: both sessions run, or are paused. over: both were saved, and each can go
-- on for both. closed: nothing any more; the row stays until the next one, for the last news.
create type private.shared_state as enum ('asking', 'joined', 'over', 'closed');
-- What one of them did and the other one hears of.
create type private.shared_news as enum ('cancelled', 'declined', 'joined', 'paused', 'resumed', 'left', 'next');

create table private.shared_sessions (
  id uuid primary key default gen_random_uuid(),
  -- Who asked, or whose session the other one came into. The minutes and the place in the cycle are theirs.
  host_id uuid not null unique references public.users (id) on delete cascade,
  guest_id uuid not null unique references public.users (id) on delete cascade,
  state private.shared_state not null,
  session_type public.session_type not null,
  duration_minutes smallint not null check (duration_minutes between 1 and 180),
  -- The 2 of "Phiên 2/4".
  cycle_position smallint not null,
  -- What the host is going to do, until the session begins.
  task_id uuid references public.tasks (id) on delete set null,
  host_session_id uuid references public.timer_sessions (id) on delete set null,
  guest_session_id uuid references public.timer_sessions (id) on delete set null,
  paused_by uuid,
  next_type public.session_type,
  next_minutes smallint,
  -- An invitation lapses, and so does the question how to go on.
  expires_at timestamptz,
  news private.shared_news,
  news_by uuid,
  news_at timestamptz,
  updated_at timestamptz not null default now(),
  check (host_id <> guest_id),
  check ((state in ('asking', 'over')) = (expires_at is not null)),
  check ((state = 'over') = (next_type is not null)),
  check ((next_type is null) = (next_minutes is null)),
  check (state <> 'asking' or session_type in ('focus', 'custom')),
  check (state = 'joined' or paused_by is null)
);
-- Whoever of the two asks: there is one row of a couple at most.
create unique index shared_sessions_couple_key on private.shared_sessions (least(host_id, guest_id), greatest(host_id, guest_id));

create trigger shared_sessions_touch_updated_at
  before update on private.shared_sessions
  for each row execute function private.touch_updated_at();

-- Helpers ---------------------------------------------------------------------

-- Every change of a timer begins with this: the two wait for each other, in the same order, also when both tap at the
-- same moment. Returns the partner.
create function private.lock_couple(p_user uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
begin
  perform 1 from public.users
  where id = p_user or id = (select partner_id from public.users where id = p_user)
  order by id for no key update;
  return (select partner_id from public.users where id = p_user);
end;
$$;

-- What the two have with each other now. One that has lapsed is as good as none.
create function private.shared_of(p_user uuid)
returns private.shared_sessions
language sql
stable
set search_path = ''
as $$
  select s from private.shared_sessions s
  where p_user in (s.host_id, s.guest_id) and s.state <> 'closed' and (s.expires_at is null or s.expires_at > now());
$$;

create function private.close_shared(p_id uuid, p_news private.shared_news default null, p_by uuid default null)
returns void
language sql
set search_path = ''
as $$
  update private.shared_sessions
  set state = 'closed', expires_at = null, next_type = null, next_minutes = null, paused_by = null,
    news = p_news, news_by = p_by, news_at = case when p_news is not null then now() end
  where id = p_id;
$$;

-- Focus sessions of today since the last long break (BR-25), on the person's own clock: focusDone() of src/lib/timer.ts.
create function private.focus_done(p_user uuid)
returns integer
language sql
stable
set search_path = ''
as $$
  select count(*)::integer
  from public.users u
  join public.timer_sessions s on s.owner_id = u.id and s.status = 'completed' and s.session_type in ('focus', 'custom')
  where u.id = p_user
    and (s.started_at at time zone u.time_zone)::date = (now() at time zone u.time_zone)::date
    and not exists (
      select 1 from public.timer_sessions b
      where b.owner_id = u.id and b.status = 'completed' and b.session_type = 'long_break' and b.started_at > s.started_at
    );
$$;

-- cyclePosition() of src/lib/timer.ts.
create function private.cycle_position(p_user uuid, p_type public.session_type)
returns integer
language sql
stable
set search_path = ''
as $$
  select (case when p_type in ('focus', 'custom') or done = 0 then done else done - 1 end) % 4 + 1
  from private.focus_done(p_user) as done;
$$;

-- taskToContinue() of src/lib/timer.ts.
create function private.task_to_continue(p_user uuid)
returns uuid
language sql
stable
set search_path = ''
as $$
  select t.id
  from (
    select task_id from public.timer_sessions
    where owner_id = p_user and status = 'completed' and session_type in ('focus', 'custom')
    order by started_at desc limit 1
  ) s
  join public.tasks t on t.id = s.task_id and t.status = 'todo';
$$;

-- BR-26: saves an ended session once and adds its time to the task. Also for the job of UC-22. In a session of both the
-- other one ends with it, whoever of them has an app open.
create or replace function private.complete_timer_session(p_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  s public.timer_sessions;
  g private.shared_sessions;
  v_next public.session_type;
  v_done integer;
begin
  perform private.lock_couple(owner_id) from public.timer_sessions where id = p_id;
  select * into s from public.timer_sessions where id = p_id and status = 'running';
  if not found then
    return;
  end if;
  select * into g from private.shared_sessions
  where state in ('asking', 'joined') and p_id in (host_session_id, guest_session_id);

  with ended as (
    update public.timer_sessions t set status = 'completed', completed_at = ends_at
    where status = 'running' and (id = p_id or g.state = 'joined' and id in (g.host_session_id, g.guest_session_id))
    returning task_id, private.focus_seconds(t) as seconds
  )
  update public.tasks t set focus_seconds = t.focus_seconds + e.seconds from ended e where t.id = e.task_id;

  if g.state = 'asking' then
    -- The host ended it alone: there is nothing left to come into.
    perform private.close_shared(g.id);
  elsif g.state = 'joined' then
    -- nextType() of src/lib/timer.ts, with the minutes of the host.
    v_done := private.focus_done(g.host_id);
    v_next := case when s.session_type not in ('focus', 'custom') then 'focus'
      when v_done > 0 and v_done % 4 = 0 then 'long_break' else 'short_break' end;
    update private.shared_sessions
    set state = 'over', paused_by = null, expires_at = s.ends_at + interval '1 hour', next_type = v_next,
      next_minutes = coalesce((
        select case v_next when 'focus' then pomodoro_minutes when 'short_break' then short_break_minutes else long_break_minutes end
        from public.settings where user_id = g.host_id
      ), 25)
    where id = g.id;
  end if;
end;
$$;

-- Starts a session. One that has already ended is saved first; one that is still running is stopped (SDD 4.2.11).
create function private.begin_session(
  p_owner uuid, p_type public.session_type, p_minutes integer, p_task_id uuid, p_starts_at timestamptz default now()
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform private.complete_timer_session(id) from public.timer_sessions
  where owner_id = p_owner and status = 'running' and paused_at is null and ends_at <= now();
  update public.timer_sessions set status = 'stopped', completed_at = now(), paused_at = null
  where owner_id = p_owner and status = 'running';

  insert into public.timer_sessions (owner_id, task_id, session_type, duration_minutes, started_at, ends_at)
  values (p_owner, p_task_id, p_type, p_minutes, p_starts_at, p_starts_at + make_interval(mins => p_minutes))
  returning id into v_id;
  return v_id;
end;
$$;

-- One's own timer ---------------------------------------------------------------

-- UC-21. Who starts something alone leaves the session of both. An open invitation goes along with a focus session; a
-- break takes it back.
create or replace function public.start_timer_session(p_type public.session_type, p_minutes integer, p_task_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
  g private.shared_sessions;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  perform private.lock_couple(v_user);
  if p_task_id is not null and not exists (select 1 from public.tasks where id = p_task_id and owner_id = v_user) then
    return jsonb_build_object('status', 'not_found');
  end if;

  v_id := private.begin_session(v_user, p_type, p_minutes, p_task_id);
  g := private.shared_of(v_user);
  if g.state = 'joined' then
    perform private.close_shared(g.id, 'left', v_user);
  elsif g.state = 'over' then
    perform private.close_shared(g.id);
  elsif g.state = 'asking' and g.host_id = v_user then
    if p_type in ('focus', 'custom') then
      update private.shared_sessions set host_session_id = v_id, session_type = p_type, duration_minutes = p_minutes where id = g.id;
    else
      perform private.close_shared(g.id, 'cancelled', v_user);
    end if;
  end if;
  return jsonb_build_object('status', 'ok', 'id', v_id);
end;
$$;

-- Pause, resume, stop, complete (UC-21, UC-22) and delete (UC-25). An action that no longer applies, for
-- example because another device was faster, changes nothing: the caller reads the current state after it.
-- In a session of both a pause is one for both, and who stops leaves alone.
create or replace function public.change_timer_session(p_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  s public.timer_sessions;
  g private.shared_sessions;
  v_ids uuid[];
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  perform private.lock_couple(v_user);
  select * into s from public.timer_sessions where id = p_id and owner_id = v_user for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if s.status = 'running' then
    if p_action <> 'delete' and s.paused_at is null and s.ends_at <= now() + interval '1 second' then
      -- The end was reached, whatever was tapped after it.
      perform private.complete_timer_session(p_id);
      return jsonb_build_object('status', 'ok');
    end if;
    g := private.shared_of(v_user);
    v_ids := case when g.state = 'joined' then array[g.host_session_id, g.guest_session_id] else array[p_id] end;
    if p_action = 'pause' and s.paused_at is null and s.started_at <= now() then
      update public.timer_sessions set paused_at = now() where id = any (v_ids);
      update private.shared_sessions set paused_by = v_user, news = 'paused', news_by = v_user, news_at = now()
      where id = g.id and state = 'joined';
    elsif p_action = 'resume' and s.paused_at is not null then
      update public.timer_sessions set ends_at = ends_at + (now() - paused_at), paused_at = null where id = any (v_ids);
      update private.shared_sessions set paused_by = null, news = 'resumed', news_by = v_user, news_at = now()
      where id = g.id and state = 'joined';
    elsif p_action in ('stop', 'delete') then
      update public.timer_sessions set status = 'stopped', completed_at = now(), paused_at = null where id = p_id;
      if g.state = 'joined' then
        perform private.close_shared(g.id, 'left', v_user);
      elsif g.state = 'asking' and g.host_id = v_user then
        perform private.close_shared(g.id, 'cancelled', v_user);
      end if;
    end if;
  end if;

  if p_action = 'delete' then
    delete from public.timer_sessions where id = p_id;
    -- "No longer counted": its time leaves the task as well.
    if s.status = 'completed' and s.task_id is not null then
      update public.tasks set focus_seconds = greatest(0, focus_seconds - private.focus_seconds(s)) where id = s.task_id;
    end if;
  end if;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- As before, with the whole length for the ring of a partner who came into a session later.
create or replace function public.partner_timer_session()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id,
    'session_type', s.session_type,
    'duration_minutes', coalesce(s.full_minutes, s.duration_minutes),
    'started_at', s.started_at,
    'ends_at', s.ends_at,
    'paused_at', s.paused_at,
    'is_private', coalesce(t.is_private, false),
    'task', case when t.id is not null and not t.is_private
      then jsonb_build_object('id', t.id, 'title', t.title, 'priority', t.priority) end)
  from public.users me
  join public.settings p on p.user_id = me.partner_id and p.share_timer
  join public.timer_sessions s on s.owner_id = me.partner_id and s.status = 'running'
  left join public.tasks t on t.id = s.task_id
  where me.id = auth.uid()
    and s.session_type in ('focus', 'custom')
    and (s.paused_at is not null or s.ends_at > now());
$$;

-- The session of both -------------------------------------------------------------

-- What the caller sees of it, and of the partner's session in it. `stamp` is another one as soon as any of this is, so
-- that an app can look often and read on only when there is something new. Of the partner's task it tells what
-- partner_timer_session() tells, and nothing of it when they do not share their timer.
create function public.shared_session()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select s.seen || jsonb_build_object('stamp', md5(s.seen::text))
  from (
    select jsonb_build_object(
      'news', case
        when g.state = 'asking' and not g.is_open
          then jsonb_build_object('what', case when g.is_host then 'missed' else 'expired' end, 'at', g.expires_at)
        when g.news_by <> auth.uid() then jsonb_build_object('what', g.news, 'at', g.news_at) end,
      'session', case when g.is_open then jsonb_build_object(
        'id', g.id,
        'state', g.state,
        'is_host', g.is_host,
        'session_type', g.session_type,
        'duration_minutes', g.duration_minutes,
        'shared_minutes', coalesce(guest.duration_minutes, g.duration_minutes),
        'cycle_position', g.cycle_position,
        'expires_at', g.expires_at,
        'paused_by_me', g.paused_by = auth.uid(),
        'next_type', g.next_type,
        'next_minutes', g.next_minutes,
        'ends_at', theirs.ends_at,
        'paused_at', theirs.paused_at,
        'is_private', t.id is not null and not t.is_told,
        'task', case when t.is_told then jsonb_build_object('id', t.id, 'title', t.title, 'priority', t.priority) end) end) as seen
    from (
      select s.*, s.host_id = auth.uid() as is_host,
        s.state <> 'closed' and (s.expires_at is null or s.expires_at > now()) as is_open
      from private.shared_sessions s
      where auth.uid() in (s.host_id, s.guest_id)
    ) g
    left join public.timer_sessions guest on guest.id = g.guest_session_id
    left join public.timer_sessions theirs on theirs.id = case when g.is_host then g.guest_session_id else g.host_session_id end
    left join lateral (
      select k.id, k.title, k.priority, not k.is_private and p.share_timer as is_told
      from public.tasks k
      join public.settings p on p.user_id = k.owner_id
      where k.id = theirs.task_id
    ) t on true
  ) s;
$$;

-- Everything that is done in it, but for pause and resume. As in change_timer_session, what no longer applies changes
-- nothing. `tell` is what the partner's devices should hear of, should no app be open there.
--   ask     invites with the running session, or with p_type and p_minutes; once more: another task
--   first   the host begins alone, and the invitation stands
--   cancel  the host takes the invitation back
--   decline the guest does not want to
--   join    into the session of the partner: with their invitation, or into what they are at, if they share it
--   leave   the other one goes on alone; once it is over, neither goes on
--   next    what follows begins for both
create function public.change_shared_session(
  p_action text, p_type public.session_type default null, p_minutes integer default null, p_task_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_partner uuid;
  -- Both count 3, 2, 1. The other device needs a moment to hear of it.
  v_begin constant timestamptz := now() + interval '4500 milliseconds';
  v_at timestamptz;
  v_left interval;
  v_host_session uuid;
  v_guest_session uuid;
  v_tell text;
  g private.shared_sessions;
  mine public.timer_sessions;
  theirs public.timer_sessions;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  v_partner := private.lock_couple(v_user);
  if v_partner is null then
    return jsonb_build_object('status', 'ok');
  end if;
  if p_task_id is not null and not exists (select 1 from public.tasks where id = p_task_id and owner_id = v_user) then
    return jsonb_build_object('status', 'not_found');
  end if;

  -- What has ended is saved first, and with it an invitation to it.
  perform private.complete_timer_session(id) from public.timer_sessions
  where owner_id in (v_user, v_partner) and status = 'running' and paused_at is null and ends_at <= now();
  g := private.shared_of(v_user);
  select * into mine from public.timer_sessions where owner_id = v_user and status = 'running';
  select * into theirs from public.timer_sessions where owner_id = v_partner and status = 'running';

  -- Both asked at the same moment.
  if p_action = 'ask' and g.state = 'asking' and g.host_id = v_partner then
    p_action := 'join';
  end if;

  if p_action = 'ask' and g.state = 'asking' then
    update private.shared_sessions set task_id = p_task_id where id = g.id;

  elsif p_action = 'ask' and g.state is distinct from 'joined' then
    if (coalesce(mine.session_type, p_type) in ('focus', 'custom')) is not true then
      return jsonb_build_object('status', 'ok');
    end if;
    delete from private.shared_sessions where v_user in (host_id, guest_id);
    insert into private.shared_sessions
      (host_id, guest_id, state, session_type, duration_minutes, cycle_position, task_id, host_session_id, expires_at)
    values (v_user, v_partner, 'asking', coalesce(mine.session_type, p_type),
      coalesce(mine.full_minutes, mine.duration_minutes, p_minutes), private.cycle_position(v_user, 'focus'),
      p_task_id, mine.id, now() + interval '10 minutes')
    returning * into g;
    v_tell := 'asked';

  elsif p_action = 'first' and g.state = 'asking' and g.host_id = v_user and mine.id is null then
    v_host_session := private.begin_session(v_user, g.session_type, g.duration_minutes, g.task_id);
    update private.shared_sessions set host_session_id = v_host_session where id = g.id;

  elsif p_action = 'cancel' and g.state = 'asking' and g.host_id = v_user then
    perform private.close_shared(g.id, 'cancelled', v_user);

  elsif p_action = 'decline' and g.state = 'asking' and g.guest_id = v_user then
    perform private.close_shared(g.id, 'declined', v_user);

  elsif p_action = 'join' and g.state is distinct from 'joined' then
    if g.state is distinct from 'asking' or g.host_id = v_user then
      if theirs.id is null or theirs.session_type not in ('focus', 'custom')
        or not exists (select 1 from public.settings where user_id = v_partner and share_timer) then
        return jsonb_build_object('status', 'ok');
      end if;
      -- As if they had asked.
      delete from private.shared_sessions where v_user in (host_id, guest_id);
      insert into private.shared_sessions
        (host_id, guest_id, state, session_type, duration_minutes, cycle_position, host_session_id, expires_at)
      values (v_partner, v_user, 'asking', theirs.session_type, coalesce(theirs.full_minutes, theirs.duration_minutes),
        private.cycle_position(v_partner, 'focus'), theirs.id, now() + interval '10 minutes')
      returning * into g;
    end if;
    v_host_session := g.host_session_id;
    if v_host_session is null then
      v_host_session := private.begin_session(v_partner, g.session_type, g.duration_minutes, g.task_id, v_begin);
      v_guest_session := private.begin_session(v_user, g.session_type, g.duration_minutes, p_task_id, v_begin);
    else
      -- It is running already, or paused: this one ends with it, and only what is left counts.
      v_left := theirs.ends_at - coalesce(theirs.paused_at, now());
      v_guest_session := private.begin_session(v_user, g.session_type,
        greatest(1, floor(extract(epoch from v_left) / 60)::integer), p_task_id);
      update public.timer_sessions
      set ends_at = now() + v_left, paused_at = case when theirs.paused_at is not null then now() end, full_minutes = g.duration_minutes
      where id = v_guest_session;
    end if;
    update private.shared_sessions
    set state = 'joined', expires_at = null, host_session_id = v_host_session, guest_session_id = v_guest_session,
      paused_by = case when theirs.paused_at is not null then v_partner end, news = 'joined', news_by = v_user, news_at = now()
    where id = g.id;
    v_tell := 'joined';

  elsif p_action = 'leave' and g.state = 'joined' then
    update public.timer_sessions set status = 'stopped', completed_at = now(), paused_at = null where id = mine.id;
    perform private.close_shared(g.id, 'left', v_user);

  elsif p_action = 'leave' and g.state = 'over' then
    perform private.close_shared(g.id);

  elsif p_action = 'next' and g.state = 'over' then
    -- A break begins at once.
    v_at := case when g.next_type = 'focus' then v_begin else now() end;
    v_host_session := private.begin_session(g.host_id, g.next_type, g.next_minutes,
      case when g.next_type = 'focus' then private.task_to_continue(g.host_id) end, v_at);
    v_guest_session := private.begin_session(g.guest_id, g.next_type, g.next_minutes,
      case when g.next_type = 'focus' then private.task_to_continue(g.guest_id) end, v_at);
    update private.shared_sessions
    set state = 'joined', expires_at = null, session_type = g.next_type, duration_minutes = g.next_minutes,
      cycle_position = private.cycle_position(g.host_id, g.next_type), next_type = null, next_minutes = null,
      host_session_id = v_host_session, guest_session_id = v_guest_session, news = 'next', news_by = v_user, news_at = now()
    where id = g.id
    returning * into g;
    v_tell := 'next';
  end if;

  return jsonb_build_object('status', 'ok', 'tell', case when v_tell is not null then
    jsonb_build_object('what', v_tell, 'partner_id', v_partner, 'session_type', g.session_type, 'duration_minutes', g.duration_minutes) end);
end;
$$;

-- BR-41: without the partner there is no session of both. What runs goes on alone.
create function private.forget_shared_session()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.shared_sessions where new.id in (host_id, guest_id);
  return null;
end;
$$;

create trigger users_forget_shared_session
  after update of partner_id on public.users
  for each row when (old.partner_id is not null and new.partner_id is distinct from old.partner_id)
  execute function private.forget_shared_session();

revoke all on function public.shared_session(),
  public.change_shared_session(text, public.session_type, integer, uuid) from public, anon;
grant execute on function public.shared_session(),
  public.change_shared_session(text, public.session_type, integer, uuid) to authenticated;
revoke all on function private.lock_couple(uuid), private.shared_of(uuid),
  private.close_shared(uuid, private.shared_news, uuid), private.focus_done(uuid),
  private.cycle_position(uuid, public.session_type), private.task_to_continue(uuid),
  private.begin_session(uuid, public.session_type, integer, uuid, timestamptz), private.forget_shared_session()
  from public, anon, authenticated;
