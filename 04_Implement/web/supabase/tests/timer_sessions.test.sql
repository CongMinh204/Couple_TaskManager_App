-- Timer sessions (BR-04, BR-05, BR-24–BR-26). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a4', 'timer-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b4', 'timer-b@test.local'),
  ('00000000-0000-0000-0000-0000000000c4', 'timer-c@test.local');
insert into public.users (id, email, display_name, time_zone) values
  ('00000000-0000-0000-0000-0000000000a4', 'timer-a@test.local', 'aiden', 'Asia/Saigon'),
  ('00000000-0000-0000-0000-0000000000b4', 'timer-b@test.local', 'Linh', 'Asia/Shanghai'),
  ('00000000-0000-0000-0000-0000000000c4', 'timer-c@test.local', 'Châu', 'America/New_York');
update public.users set partner_id = '00000000-0000-0000-0000-0000000000b4' where id = '00000000-0000-0000-0000-0000000000a4';
update public.users set partner_id = '00000000-0000-0000-0000-0000000000a4' where id = '00000000-0000-0000-0000-0000000000b4';

create function pg_temp.login(p_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;
create temp table t_ids (name text primary key, id uuid);
grant all on t_ids to authenticated;
create function pg_temp.id_of(p_name text) returns uuid language sql as $$ select id from t_ids where name = p_name $$;
-- Moves a session into the past, as if the time had gone by.
create function pg_temp.age(p_name text, p_by interval) returns void language sql as $$
  update public.timer_sessions
  set started_at = started_at - p_by, ends_at = ends_at - p_by, paused_at = paused_at - p_by
  where id = pg_temp.id_of(p_name);
$$;
-- Rows a statement changes. A refused one changes none: it raises an error, or RLS leaves it no rows
-- where the database grants new tables to every role (the local Supabase image does, the project does not).
create function pg_temp.rows_changed(p_sql text) returns bigint language plpgsql as $$
declare
  n bigint;
begin
  execute p_sql;
  get diagnostics n = row_count;
  return n;
exception when insufficient_privilege then
  return 0;
end;
$$;

-- UC-21: start --------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a4');
insert into t_ids select 'task', (public.create_task(jsonb_build_object('title', 'Ôn tập', 'due_date', '2027-01-05')) ->> 'id')::uuid;
insert into t_ids select 'private', (public.create_task(jsonb_build_object('title', 'Quà', 'due_date', '2027-01-05', 'is_private', true)) ->> 'id')::uuid;
insert into t_ids select 's1', (public.start_timer_session('focus', 25, pg_temp.id_of('task')) ->> 'id')::uuid;
select is((select ends_at - started_at from public.timer_sessions where id = pg_temp.id_of('s1')), interval '25 minutes',
  'a session stores its start and planned end (BR-24)');
select throws_ok($$ select public.start_timer_session('custom', 0) $$, '23514', null, 'less than 1 minute is refused (MSG19)');
select throws_ok($$ select public.start_timer_session('custom', 181) $$, '23514', null, 'more than 180 minutes is refused (MSG19)');
select is(public.start_timer_session('focus', 25, gen_random_uuid()) ->> 'status', 'not_found', 'an unknown task is refused');

-- Pause and resume ----------------------------------------------------------
select public.change_timer_session(pg_temp.id_of('s1'), 'pause');
select ok((select paused_at is not null from public.timer_sessions where id = pg_temp.id_of('s1')), 'paused');
reset role;
update public.timer_sessions set started_at = started_at - interval '15 minutes', ends_at = ends_at - interval '15 minutes',
  paused_at = paused_at - interval '10 minutes' where id = pg_temp.id_of('s1');
select pg_temp.login('00000000-0000-0000-0000-0000000000a4');
select public.change_timer_session(pg_temp.id_of('s1'), 'resume');
select is((select ends_at - now() from public.timer_sessions where id = pg_temp.id_of('s1')), interval '20 minutes',
  'resuming after 5 minutes of work and 10 of pause leaves 20 minutes');
select ok((select paused_at is null from public.timer_sessions where id = pg_temp.id_of('s1')), 'running again');
select public.change_timer_session(pg_temp.id_of('s1'), 'complete');
select is((select status from public.timer_sessions where id = pg_temp.id_of('s1')), 'running'::public.session_status,
  'a session cannot be completed before its end');

-- UC-22: complete -----------------------------------------------------------
reset role;
select pg_temp.age('s1', interval '20 minutes');
select pg_temp.login('00000000-0000-0000-0000-0000000000a4');
select public.change_timer_session(pg_temp.id_of('s1'), 'complete');
select is((select status from public.timer_sessions where id = pg_temp.id_of('s1')), 'completed'::public.session_status, 'completed at its end');
select is((select focus_seconds from public.tasks where id = pg_temp.id_of('task')), 1500, 'its time is added to the task (BR-26)');
select public.change_timer_session(pg_temp.id_of('s1'), 'complete');
select is((select focus_seconds from public.tasks where id = pg_temp.id_of('task')), 1500, 'completing twice counts once');

-- Stop ------------------------------------------------------------------------
insert into t_ids select 's2', (public.start_timer_session('focus', 25, pg_temp.id_of('task')) ->> 'id')::uuid;
select public.change_timer_session(pg_temp.id_of('s2'), 'stop');
select is((select status from public.timer_sessions where id = pg_temp.id_of('s2')), 'stopped'::public.session_status, 'stopped early');
select is((select focus_seconds from public.tasks where id = pg_temp.id_of('task')), 1500, 'a stopped session adds no time');

-- One running session --------------------------------------------------------
insert into t_ids select 's3', (public.start_timer_session('focus', 25, pg_temp.id_of('private')) ->> 'id')::uuid;
insert into t_ids select 's4', (public.start_timer_session('short_break', 5) ->> 'id')::uuid;
select is((select status from public.timer_sessions where id = pg_temp.id_of('s3')), 'stopped'::public.session_status,
  'starting a session stops the running one');
reset role;
select pg_temp.age('s4', interval '1 hour');
select pg_temp.login('00000000-0000-0000-0000-0000000000a4');
insert into t_ids select 's5', (public.start_timer_session('custom', 40, pg_temp.id_of('private')) ->> 'id')::uuid;
select is((select status from public.timer_sessions where id = pg_temp.id_of('s4')), 'completed'::public.session_status,
  'one that had already ended is saved instead');
select is((select completed_at from public.timer_sessions where id = pg_temp.id_of('s4')),
  (select ends_at from public.timer_sessions where id = pg_temp.id_of('s4')), 'with its own end time');
reset role;
select pg_temp.age('s5', interval '1 hour');
select pg_temp.login('00000000-0000-0000-0000-0000000000a4');
select public.change_timer_session(pg_temp.id_of('s5'), 'stop');
select is((select status from public.timer_sessions where id = pg_temp.id_of('s5')), 'completed'::public.session_status,
  'stopping after the end still saves the session');
select is((select focus_seconds from public.tasks where id = pg_temp.id_of('private')), 2400, 'a custom session counts as focus time');
insert into t_ids select 's6', (public.start_timer_session('focus', 25) ->> 'id')::uuid;

-- The partner: history only, without the names of private tasks ---------------
select pg_temp.login('00000000-0000-0000-0000-0000000000b4');
select is((select array_agg(s.name order by s.name) from t_ids s join public.timer_sessions t on t.id = s.id), array['s1', 's4', 's5'],
  'the partner sees the completed sessions only');
select is((select array_agg(s.name) from t_ids s join public.timer_sessions t on t.id = s.id join public.tasks k on k.id = t.task_id), array['s1'],
  'and no private task behind them (BR-05)');
select is(public.change_timer_session(pg_temp.id_of('s1'), 'delete') ->> 'status', 'not_found', 'the partner cannot delete a session (BR-04)');
select is(public.change_timer_session(pg_temp.id_of('s6'), 'stop') ->> 'status', 'not_found', 'the partner cannot stop a session');
select is(public.start_timer_session('focus', 25, pg_temp.id_of('task')) ->> 'status', 'not_found', 'the partner cannot use the owner''s task');
select throws_ok($$ insert into public.timer_sessions (owner_id, session_type, duration_minutes, ends_at)
  values ('00000000-0000-0000-0000-0000000000b4', 'focus', 25, now() + interval '25 minutes') $$, '42501', null, 'no direct insert');

select pg_temp.login('00000000-0000-0000-0000-0000000000c4');
select is((select count(*)::int from public.timer_sessions), 0, 'other people see nothing');

-- UC-25: delete ----------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a4');
select is(pg_temp.rows_changed($$ update public.timer_sessions set duration_minutes = 100 $$), 0::bigint, 'the owner cannot change sessions directly');
select is(pg_temp.rows_changed($$ delete from public.timer_sessions $$), 0::bigint, 'nor delete them directly');
select is(public.change_timer_session(pg_temp.id_of('s1'), 'delete') ->> 'status', 'ok', 'the owner deletes a session');
select ok(not exists (select 1 from public.timer_sessions where id = pg_temp.id_of('s1')), 'it is gone');
select is((select focus_seconds from public.tasks where id = pg_temp.id_of('task')), 0, 'and no longer counted on the task');
select is(public.change_timer_session(pg_temp.id_of('s2'), 'delete') ->> 'status', 'ok', 'a stopped session can go too');
select is((select focus_seconds from public.tasks where id = pg_temp.id_of('task')), 0, 'without changing the task');

-- A deleted task keeps its history --------------------------------------------
select public.delete_task(pg_temp.id_of('private'), 'this');
select ok((select task_id is null from public.timer_sessions where id = pg_temp.id_of('s5')), 'the session of a deleted task stays, without a task');

select set_config('request.jwt.claims', '', true);
select throws_ok($$ select public.start_timer_session('focus', 25) $$, '42501', null, 'signed out: refused');
set local role anon;
select throws_ok($$ select public.change_timer_session(gen_random_uuid(), 'stop') $$, '42501', null, 'anon cannot call the functions');

select * from finish();
rollback;
