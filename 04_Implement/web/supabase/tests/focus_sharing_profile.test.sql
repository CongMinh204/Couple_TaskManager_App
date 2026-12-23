-- Sharing a running session, moving sessions, pictures, nicknames and deleting completed tasks
-- (BR-04, BR-05, BR-26, UC-36). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(43);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a6', 'share-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b6', 'share-b@test.local'),
  ('00000000-0000-0000-0000-0000000000c6', 'share-c@test.local');
insert into public.users (id, email, display_name, time_zone) values
  ('00000000-0000-0000-0000-0000000000a6', 'share-a@test.local', 'aiden', 'Asia/Saigon'),
  ('00000000-0000-0000-0000-0000000000b6', 'share-b@test.local', 'Linh', 'Asia/Shanghai'),
  ('00000000-0000-0000-0000-0000000000c6', 'share-c@test.local', 'Châu', 'America/New_York');
insert into public.settings (user_id) values
  ('00000000-0000-0000-0000-0000000000a6'),
  ('00000000-0000-0000-0000-0000000000b6'),
  ('00000000-0000-0000-0000-0000000000c6');
update public.users set partner_id = '00000000-0000-0000-0000-0000000000b6' where id = '00000000-0000-0000-0000-0000000000a6';
update public.users set partner_id = '00000000-0000-0000-0000-0000000000a6' where id = '00000000-0000-0000-0000-0000000000b6';

create function pg_temp.login(p_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;
create temp table t_ids (name text primary key, id uuid);
grant all on t_ids to authenticated;
create function pg_temp.id_of(p_name text) returns uuid language sql as $$ select id from t_ids where name = p_name $$;
create function pg_temp.focus_of(p_name text) returns integer language sql as $$
  select focus_seconds from public.tasks where id = pg_temp.id_of(p_name)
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

-- Settings ------------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a6');
select results_eq(
  $$ select share_timer, focus_music, cardinality(skipped_songs), end_bell::text, partner_nickname from public.settings $$,
  $$ values (true, true, 0, 'two_notes', null::text) $$,
  'sharing and music are on, the bell is two notes, there is no nickname');
select lives_ok(
  $$ update public.settings set share_timer = true, focus_music = false, skipped_songs = '{kids}', end_bell = 'off', partner_nickname = 'Bé Linh' $$,
  'A changes them');
select throws_ok($$ update public.settings set partner_nickname = repeat('x', 21) $$, '23514', null, 'a nickname has 20 characters at most');
select throws_ok($$ update public.settings set partner_nickname = '  ' $$, '23514', null, 'an empty nickname is refused');
select throws_ok($$ update public.settings set end_bell = 'drum' $$, '22P02', null, 'an unknown bell is refused');

-- Pictures --------------------------------------------------------------------
select lives_ok($$ insert into public.avatars (mime_type, image) values ('image/webp', '\x0102') $$, 'A adds a picture');
select is((select user_id from public.avatars), '00000000-0000-0000-0000-0000000000a6'::uuid, 'it is A''s own');
select lives_ok(
  $$ insert into public.avatars (mime_type, image) values ('image/jpeg', '\x030405')
     on conflict (user_id) do update set mime_type = excluded.mime_type, image = excluded.image $$,
  'a second picture replaces the first');
select is((select mime_type || octet_length(image) from public.avatars), 'image/jpeg3', 'the new one is kept');
select throws_ok($$ update public.avatars set mime_type = 'image/svg+xml' $$, '23514', null, 'only WebP and JPEG');
select throws_ok($$ update public.avatars set image = decode(repeat('00', 300001), 'hex') $$, '23514', null, 'a large picture is refused');
select is(pg_temp.rows_changed(
  $$ insert into public.avatars (user_id, mime_type, image) values ('00000000-0000-0000-0000-0000000000b6', 'image/webp', '\x01') $$),
  0::bigint, 'A cannot add a picture for B');

select pg_temp.login('00000000-0000-0000-0000-0000000000b6');
select is((select count(*)::int from public.avatars), 1, 'the partner sees the picture');
select is(pg_temp.rows_changed($$ update public.avatars set image = '\x09' $$), 0::bigint, 'but cannot change it');
select is(pg_temp.rows_changed($$ delete from public.avatars $$), 0::bigint, 'or delete it');
select is((select count(*)::int from public.settings where partner_nickname is not null), 0, 'the partner does not see the nickname');
select pg_temp.login('00000000-0000-0000-0000-0000000000c6');
select is((select count(*)::int from public.avatars), 0, 'a stranger does not see the picture');

-- The partner's running session ----------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a6');
insert into t_ids select 'srs', (public.create_task(jsonb_build_object('title', 'Viết SRS', 'due_date', '2027-01-05', 'priority', 'high')) ->> 'id')::uuid;
insert into t_ids select 'sdd', (public.create_task(jsonb_build_object('title', 'Vẽ SDD', 'due_date', '2027-01-05')) ->> 'id')::uuid;
insert into t_ids select 'gift', (public.create_task(jsonb_build_object('title', 'Quà', 'due_date', '2027-01-05', 'is_private', true)) ->> 'id')::uuid;
select is(public.partner_timer_session(), null, 'B has no session');
insert into t_ids select 's1', (public.start_timer_session('focus', 25, pg_temp.id_of('srs')) ->> 'id')::uuid;

select pg_temp.login('00000000-0000-0000-0000-0000000000b6');
select is(public.partner_timer_session() -> 'task' ->> 'title', 'Viết SRS', 'B sees what A works on');
select is(public.partner_timer_session() -> 'task' ->> 'priority', 'high', 'and its priority');
select is((public.partner_timer_session() ->> 'ends_at')::timestamptz, now() + interval '25 minutes', 'and when it ends');
select is((select count(*)::int from public.timer_sessions), 0, 'but not the row itself');
select pg_temp.login('00000000-0000-0000-0000-0000000000c6');
select is(public.partner_timer_session(), null, 'a stranger sees nothing');

select pg_temp.login('00000000-0000-0000-0000-0000000000a6');
select public.change_timer_session(pg_temp.id_of('s1'), 'pause');
select pg_temp.login('00000000-0000-0000-0000-0000000000b6');
select ok(public.partner_timer_session() ->> 'paused_at' is not null, 'a paused session is shown as paused');

select pg_temp.login('00000000-0000-0000-0000-0000000000a6');
update public.settings set share_timer = false;
select pg_temp.login('00000000-0000-0000-0000-0000000000b6');
select is(public.partner_timer_session(), null, 'nothing is shown once A stops sharing');

select pg_temp.login('00000000-0000-0000-0000-0000000000a6');
update public.settings set share_timer = true;
insert into t_ids select 's2', (public.start_timer_session('custom', 40, pg_temp.id_of('gift')) ->> 'id')::uuid;
select pg_temp.login('00000000-0000-0000-0000-0000000000b6');
select ok((public.partner_timer_session() ->> 'is_private')::boolean and jsonb_typeof(public.partner_timer_session() -> 'task') = 'null',
  'a private task has no name (BR-05)');
select pg_temp.login('00000000-0000-0000-0000-0000000000a6');
select public.start_timer_session('short_break', 5);
select pg_temp.login('00000000-0000-0000-0000-0000000000b6');
select is(public.partner_timer_session(), null, 'a break is no focus session');

-- Moving a session to another task (BR-26) ---------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a6');
insert into t_ids select 's3', (public.start_timer_session('focus', 25, pg_temp.id_of('srs')) ->> 'id')::uuid;
select is(public.move_timer_session(pg_temp.id_of('s3'), pg_temp.id_of('sdd')) ->> 'status', 'not_found', 'a running session is not moved');
reset role;
update public.timer_sessions set started_at = started_at - interval '1 hour', ends_at = ends_at - interval '1 hour'
where id = pg_temp.id_of('s3');
select pg_temp.login('00000000-0000-0000-0000-0000000000b6');
select is(public.partner_timer_session(), null, 'a session past its end is not shown');
select pg_temp.login('00000000-0000-0000-0000-0000000000a6');
select public.change_timer_session(pg_temp.id_of('s3'), 'complete');
select is(pg_temp.focus_of('srs'), 1500, 'the time is on the first task');
select public.move_timer_session(pg_temp.id_of('s3'), pg_temp.id_of('sdd'));
select is(array[pg_temp.focus_of('srs'), pg_temp.focus_of('sdd')], array[0, 1500], 'the time goes along');
select public.move_timer_session(pg_temp.id_of('s3'), pg_temp.id_of('sdd'));
select is(pg_temp.focus_of('sdd'), 1500, 'the same task again changes nothing');
select public.move_timer_session(pg_temp.id_of('s3'), null);
select is(array[pg_temp.focus_of('sdd'), (select count(*)::int from public.timer_sessions where task_id is null and id = pg_temp.id_of('s3'))],
  array[0, 1], 'a session can be left without a task');
select public.move_timer_session(pg_temp.id_of('s3'), pg_temp.id_of('srs'));
select is(pg_temp.focus_of('srs'), 1500, 'and get one again');
select pg_temp.login('00000000-0000-0000-0000-0000000000b6');
insert into t_ids select 'b-task', (public.create_task(jsonb_build_object('title', 'Việc của Linh', 'due_date', '2027-01-05')) ->> 'id')::uuid;
select is(public.move_timer_session(pg_temp.id_of('s3'), pg_temp.id_of('b-task')) ->> 'status', 'not_found', 'the partner cannot move it');
select pg_temp.login('00000000-0000-0000-0000-0000000000a6');
select is(public.move_timer_session(pg_temp.id_of('s3'), pg_temp.id_of('b-task')) ->> 'status', 'not_found', 'nor can A give it to a task of B');

-- UC-36: delete the completed tasks ---------------------------------------------------
insert into t_ids select 'daily', (public.create_task(jsonb_build_object('title', 'Từ mới', 'due_date', '2027-01-05',
  'recurrence', jsonb_build_object('repeat_type', 'daily'))) ->> 'id')::uuid;
insert into t_ids select 'once', (public.create_task(jsonb_build_object('title', 'Một lần', 'due_date', '2027-01-05',
  'recurrence', jsonb_build_object('repeat_type', 'daily', 'max_count', 1))) ->> 'id')::uuid;
select public.complete_task(pg_temp.id_of(n)) from unnest(array['srs', 'daily', 'once']) n;
select pg_temp.login('00000000-0000-0000-0000-0000000000b6');
select public.complete_task(pg_temp.id_of('b-task'));
select pg_temp.login('00000000-0000-0000-0000-0000000000a6');
select is(public.delete_completed_tasks() ->> 'count', '3', 'every completed task of A is deleted');
select is((select count(*)::int from public.tasks where status = 'done' and owner_id = auth.uid()), 0, 'none is left');
select is((select count(*)::int from public.tasks where title = 'Từ mới' and status = 'todo'), 1, 'the series goes on');
select is((select count(*)::int from public.recurrences), 1, 'a series without tasks is removed');
select ok((select task_id is null and status = 'completed' from public.timer_sessions where id = pg_temp.id_of('s3')), 'its session stays in the history');
select is((select count(*)::int from public.tasks where id = pg_temp.id_of('b-task')), 1, 'the partner''s completed task stays');

-- Unpairing ---------------------------------------------------------------------------
select public.unpair_users();
select is((select partner_nickname from public.settings), null, 'the nickname is forgotten');

select * from finish();
rollback;
