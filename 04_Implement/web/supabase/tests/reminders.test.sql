-- Reminders and the devices that get them (UC-18–UC-20, UC-22; BR-20–BR-24). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(56);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000aa', 'remind-a@test.local'),
  ('00000000-0000-0000-0000-0000000000ba', 'remind-b@test.local'),
  ('00000000-0000-0000-0000-0000000000ca', 'remind-c@test.local');
insert into public.users (id, email, display_name, time_zone) values
  ('00000000-0000-0000-0000-0000000000aa', 'remind-a@test.local', 'aiden', 'Asia/Saigon'),
  ('00000000-0000-0000-0000-0000000000ba', 'remind-b@test.local', 'Linh', 'Europe/Berlin'),
  ('00000000-0000-0000-0000-0000000000ca', 'remind-c@test.local', 'Châu', 'Asia/Saigon');
update public.users set partner_id = '00000000-0000-0000-0000-0000000000ba' where id = '00000000-0000-0000-0000-0000000000aa';
update public.users set partner_id = '00000000-0000-0000-0000-0000000000aa' where id = '00000000-0000-0000-0000-0000000000ba';
insert into public.settings (user_id, language) values
  ('00000000-0000-0000-0000-0000000000aa', 'vi'),
  ('00000000-0000-0000-0000-0000000000ba', 'de'),
  ('00000000-0000-0000-0000-0000000000ca', 'en');

create function pg_temp.login(p_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;
-- Rows a statement changes; see timer_sessions.test.sql.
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
create function pg_temp.device(p_name text) returns void language sql as $$
  select public.save_push_subscription('https://push.test/' || p_name, 'key-' || p_name, 'auth');
$$;
-- The names of a person's devices.
create function pg_temp.devices(p_owner text) returns text language sql as $$
  select string_agg(replace(endpoint, 'https://push.test/', ''), ', ' order by endpoint)
  from public.push_subscriptions where user_id::text like '%' || p_owner || 'a';
$$;

-- UC-18: devices --------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000aa');
select pg_temp.device('phone');
select pg_temp.device('laptop');
select pg_temp.device('phone');
select is(pg_temp.devices('a'), 'laptop, phone', 'A turns on two devices, one of them twice');
select is(
  pg_temp.rows_changed($$ insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
    values ('00000000-0000-0000-0000-0000000000ba', 'https://push.test/x', 'x', 'x') $$), 0::bigint,
  'nobody writes a device into the table, for themselves or for others');
select is(pg_temp.rows_changed($$ delete from public.push_subscriptions $$), 0::bigint, 'or takes one out of it');

select pg_temp.login('00000000-0000-0000-0000-0000000000ba');
select is((select count(*) from public.push_subscriptions), 0::bigint, 'the partner does not see the devices of A');
select public.delete_push_subscription('https://push.test/laptop');
select pg_temp.device('phone');
reset role;
select is(pg_temp.devices('a'), 'laptop', 'B cannot turn off a device of A, but a phone goes with who is signed in on it');
select is(pg_temp.devices('b'), 'phone', 'so B has it now');
select pg_temp.login('00000000-0000-0000-0000-0000000000ba');
select public.delete_push_subscription('https://push.test/phone');
select is(pg_temp.devices('b'), null, 'B turns it off');

select pg_temp.login('00000000-0000-0000-0000-0000000000aa');
reset role;
update public.push_subscriptions set updated_at = now() - interval '1 day';
select pg_temp.login('00000000-0000-0000-0000-0000000000aa');
select pg_temp.device('d' || n) from generate_series(1, 10) as n;
select is((select count(*) from public.push_subscriptions), 10::bigint, 'ten devices are kept');
select ok(pg_temp.devices('a') not like '%laptop%', 'the one that was not seen for longest leaves');
select set_config('request.jwt.claims', '', true);
select throws_ok($$ select pg_temp.device('x') $$, '42501', null, 'who is not signed in has no device');

reset role;
delete from public.push_subscriptions;
insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values
  ('00000000-0000-0000-0000-0000000000aa', 'https://push.test/a1', 'key', 'auth'),
  ('00000000-0000-0000-0000-0000000000aa', 'https://push.test/a2', 'key', 'auth'),
  ('00000000-0000-0000-0000-0000000000ba', 'https://push.test/b1', 'key', 'auth');

-- What is due. Days of January 2027; the 5th is a Tuesday. -------------------------
create temp table t_ids (name text primary key, id uuid not null default gen_random_uuid());
create function pg_temp.id_of(p_name text) returns uuid language sql as $$ select id from t_ids where name = p_name $$;
create function pg_temp.new_id(p_name text) returns uuid language sql as $$ insert into t_ids (name) values (p_name) returning id $$;
-- A task of A. Without p_start it is an all-day one.
create function pg_temp.task(p_name text, p_day date, p_start time, p_lead integer, p_series uuid default null) returns void
language sql as $$
  insert into public.tasks (id, owner_id, series_id, title, due_date, is_all_day, start_at, end_at, lead_minutes, updated_at)
  values (pg_temp.new_id(p_name), '00000000-0000-0000-0000-0000000000aa', p_series, p_name, p_day, p_start is null,
    private.local_ts(p_day, p_start, 'Asia/Saigon'), private.local_ts(p_day, p_start, 'Asia/Saigon') + interval '1 hour',
    p_lead, '2026-12-01');
$$;
create function pg_temp.series(p_name text, p_type public.repeat_type, p_anchor date, p_end date default null, p_max integer default null)
returns uuid language sql as $$
  insert into public.recurrences (id, owner_id, repeat_type, anchor_date, end_date, max_count)
  values (pg_temp.new_id(p_name), '00000000-0000-0000-0000-0000000000aa', p_type, p_anchor, p_end, p_max) returning id;
$$;
create function pg_temp.habit(p_name text, p_owner text, p_time time, p_weekdays smallint[] default '{1,2,3,4,5,6,7}', p_target integer default 1)
returns void language sql as $$
  insert into public.habits (id, owner_id, name, icon, color, weekdays, daily_target, reminder_time, start_date, created_at)
  values (pg_temp.new_id(p_name), ('00000000-0000-0000-0000-0000000000' || p_owner || 'a')::uuid, p_name, 'droplet', 'accent',
    p_weekdays, p_target, p_time, '2027-01-04', '2026-12-01');
$$;
-- What is due at a time in Sài Gòn: each name with the day that it is about.
create function pg_temp.due(p_at text) returns text language sql as $$
  select string_agg(i.name || coalesce(' ' || to_char(d.day, 'FMDD/FMMM'), ''), ', ' order by i.name)
  from private.due_reminders((p_at::timestamp) at time zone 'Asia/Saigon') d join t_ids i on i.id = d.item_id;
$$;

select pg_temp.task('meeting', '2027-01-05', '14:00', 15);
select is(pg_temp.due('2027-01-05 13:44:59'), null, 'not yet');
select is(pg_temp.due('2027-01-05 13:45'), 'meeting 5/1', 'a task is due as long before its start as it says');
select is(pg_temp.due('2027-01-05 13:54:59'), 'meeting 5/1', 'and for ten minutes, in case a sender fails');
select is(pg_temp.due('2027-01-05 13:55'), null, 'not later');
update public.tasks set updated_at = private.local_ts('2027-01-05', '13:47', 'Asia/Saigon') where id = pg_temp.id_of('meeting');
select is(pg_temp.due('2027-01-05 13:48'), null, 'a task that was typed after its reminder has none');
delete from public.tasks;

select pg_temp.task('at the start', '2027-01-05', '08:00', 0);
select pg_temp.task('a day before', '2027-01-06', '08:00', 1440);
select pg_temp.task('no reminder', '2027-01-05', '08:00', null);
select pg_temp.task('done', '2027-01-05', '08:00', 0);
update public.tasks set status = 'done', completed_at = '2027-01-05' where title = 'done';
select is(pg_temp.due('2027-01-05 08:00'), 'a day before 6/1, at the start 5/1', 'at the start, a day before, never, and not when it is done');
delete from public.tasks;

-- BR-21
select pg_temp.task('all day', '2027-01-05', null, 0);
select pg_temp.task('all day, usual lead', '2027-01-05', null, 15);
select pg_temp.task('tomorrow', '2027-01-06', null, 1440);
select is(pg_temp.due('2027-01-05 08:59'), null, 'an all-day task waits for the hour of Settings');
select is(pg_temp.due('2027-01-05 09:00'), 'all day 5/1, all day, usual lead 5/1, tomorrow 6/1', 'nine o''clock, on the day or the day before');
update public.settings set all_day_reminder_time = '07:30' where user_id = '00000000-0000-0000-0000-0000000000aa';
select is(pg_temp.due('2027-01-05 07:31'), 'all day 5/1, all day, usual lead 5/1, tomorrow 6/1', 'another hour counts at once');
select is(pg_temp.due('2027-01-05 09:00'), null, 'and the old one no more');
delete from public.tasks;

-- A series whose latest task nobody has ticked
select pg_temp.task('daily', '2027-01-05', '08:00', 15, pg_temp.series('s1', 'daily', '2027-01-05', p_end => '2027-01-10'));
select pg_temp.task('weekly', '2027-01-05', '08:00', 15, pg_temp.series('s2', 'weekly', '2027-01-05'));
select pg_temp.task('twice', '2027-01-05', '08:00', 15, pg_temp.series('s3', 'daily', '2027-01-05', p_max => 2));
select pg_temp.task('eve', '2027-01-05', null, 1440, pg_temp.series('s4', 'daily', '2027-01-05'));
select is(pg_temp.due('2027-01-05 07:45'), 'daily 5/1, twice 5/1, weekly 5/1', 'the first day');
select is(pg_temp.due('2027-01-06 07:45'), 'daily 6/1, twice 6/1', 'the next day of the rule is reminded of although the task is open');
select is(pg_temp.due('2027-01-12 07:45'), 'twice 12/1, weekly 12/1', 'a week later; the daily one has ended');
select is(pg_temp.due('2027-01-05 07:30'), 'eve 6/1', 'a day before the next one');
update public.recurrences set occurrence_count = 2 where id = pg_temp.id_of('s3');
select is(pg_temp.due('2027-01-06 07:45'), 'daily 6/1', 'none after the last time');
update public.tasks set status = 'done', completed_at = '2027-01-05' where title = 'daily';
select pg_temp.task('daily, next', '2027-01-07', '08:00', 15, pg_temp.id_of('s1'));
select is(pg_temp.due('2027-01-06 07:45'), null, 'a ticked one is followed by its own next task');
select is(pg_temp.due('2027-01-07 07:45'), 'daily, next 7/1', 'which has its own reminder');
update public.tasks set status = 'todo', completed_at = null, updated_at = '2026-12-01' where title = 'daily';
select is(pg_temp.due('2027-01-08 07:45'), 'daily, next 8/1', 'only the latest one speaks for the days after it');
delete from public.tasks;

select pg_temp.task('monthly', '2027-01-31', '08:00', 0, pg_temp.series('s5', 'monthly', '2027-01-31'));
select is(pg_temp.due('2027-02-28 08:00'), 'monthly 28/2', 'the last day of a shorter month');
select is(pg_temp.due('2027-03-31 08:00'), 'monthly 31/3', 'and the same day again after it');
select is(pg_temp.due('2027-03-28 08:00'), null, 'not the day of the shorter month');
delete from public.tasks;

-- Habits
select pg_temp.habit('mon, wed', 'a', '20:00', '{1,3}');
select pg_temp.habit('water', 'a', '20:00', p_target => 8);
select pg_temp.habit('late', 'a', '23:55');
select pg_temp.habit('of B', 'b', '20:00');
select is(pg_temp.due('2027-01-04 20:00'), 'mon, wed 4/1, water 4/1', 'habits at their time');
select is(pg_temp.due('2027-01-05 20:00'), 'water 5/1', 'on their weekdays');
select is(pg_temp.due('2027-01-03 20:00'), null, 'from their start date on');
select is(pg_temp.due('2027-01-05 02:00'), 'of B 4/1', 'each in the time zone of its owner');
select is(pg_temp.due('2027-01-06 00:03'), 'late 5/1', 'a minute to midnight belongs to the day before');
insert into public.habit_logs (habit_id, owner_id, log_date, count) values
  (pg_temp.id_of('water'), '00000000-0000-0000-0000-0000000000aa', '2027-01-05', 7);
select is(pg_temp.due('2027-01-05 20:00'), 'water 5/1', 'seven glasses of eight');
update public.habit_logs set count = 8;
select is(pg_temp.due('2027-01-05 20:00'), null, 'nothing more to remind of');
update public.habits set is_archived = true;
select is(pg_temp.due('2027-01-07 20:00'), null, 'archived ones are silent');
delete from public.habits;

-- UC-22
insert into public.timer_sessions (id, owner_id, session_type, duration_minutes, started_at, ends_at) values
  (pg_temp.new_id('session'), '00000000-0000-0000-0000-0000000000aa', 'focus', 25, '2027-01-05 03:00+00', '2027-01-05 03:25+00');
select is(pg_temp.due('2027-01-05 10:24:59'), null, 'a session that still runs has not ended');
select is(pg_temp.due('2027-01-05 10:25:00'), 'session', 'the devices are told when it ends');
update public.timer_sessions set paused_at = '2027-01-05 03:20+00';
select is(pg_temp.due('2027-01-05 10:26'), null, 'a paused session does not end');
update public.timer_sessions set paused_at = null, status = 'completed', completed_at = ends_at;
select is(pg_temp.due('2027-01-05 10:26'), 'session', 'also when an open app has saved it');
update public.timer_sessions set status = 'stopped';
select is(pg_temp.due('2027-01-05 10:26'), null, 'but not when it was stopped');
delete from public.timer_sessions;

-- Sending ---------------------------------------------------------------------------
insert into public.tasks (id, owner_id, title, due_date, is_all_day, start_at, end_at, lead_minutes, is_private, updated_at) values
  (pg_temp.new_id('now'), '00000000-0000-0000-0000-0000000000aa', 'Quà', (now() at time zone 'Asia/Saigon')::date, false,
    now() + interval '14 minutes', now() + interval '1 hour', 15, true, now() - interval '1 day'),
  (pg_temp.new_id('of C'), '00000000-0000-0000-0000-0000000000ca', 'Của C', (now() at time zone 'Asia/Saigon')::date, false,
    now() + interval '14 minutes', now() + interval '1 hour', 15, false, now() - interval '1 day');
insert into public.timer_sessions (id, owner_id, task_id, session_type, duration_minutes, started_at, ends_at) values
  (pg_temp.new_id('b'), '00000000-0000-0000-0000-0000000000ba', null, 'short_break', 5, now() - interval '6 minutes', now() - interval '1 minute'),
  (pg_temp.new_id('old'), '00000000-0000-0000-0000-0000000000ca', null, 'focus', 25, now() - interval '2 hours', now() - interval '65 minutes');

select pg_temp.login('00000000-0000-0000-0000-0000000000aa');
select throws_ok($$ select public.take_due_reminders() $$, '42501', null, 'nobody but the server takes what is due');
select throws_ok($$ select public.finish_reminders('{}', '{https://push.test/b1}') $$, '42501', null, 'or says that a device is gone');
reset role;

select ok(private.has_due_reminders(), 'there is something to send');
-- It calls nobody here: a new database does not have the secrets for it.
select private.call_dispatch();
select is((select status::text from public.timer_sessions where id = pg_temp.id_of('old')), 'completed', 'a session of over an hour ago goes into the history');
select is((select status::text from public.timer_sessions where id = pg_temp.id_of('b')), 'running', 'a later one waits for the app');

create temp table t_taken as select e.* from jsonb_array_elements(public.take_due_reminders()) as e (it);
select is(
  (select string_agg(concat_ws(' ', i.name, it ->> 'language', it -> 'task' ->> 'title', it -> 'task' ->> 'is_private',
     it -> 'session' ->> 'session_type', jsonb_array_length(it -> 'devices')), ', ' order by i.name)
   from t_taken join t_ids i on i.id = (it ->> 'id')::uuid),
  'b de short_break 1, now vi Quà true 2', 'each goes to the devices of its owner; C has none');
select is((select it ->> 'starts_at' from t_taken where it ->> 'starts_at' is not null),
  to_char((now() + interval '14 minutes') at time zone 'Asia/Saigon', 'HH24:MI'), 'with the time on the clocks of the owner');
select is(public.take_due_reminders(), '[]'::jsonb, 'nobody takes them twice');
select ok(not private.has_due_reminders(), 'and there is nothing left to do');

update private.sent_reminders set taken_at = now() - interval '61 seconds';
select is(jsonb_array_length(public.take_due_reminders()), 2, 'what a sender has not sent within a minute is there for the next one');
select public.finish_reminders(array[pg_temp.id_of('now')], '{https://push.test/a2}');
update private.sent_reminders set taken_at = now() - interval '61 seconds';
select is((select string_agg(it ->> 'language', ', ') from jsonb_array_elements(public.take_due_reminders()) as e (it)), 'de', 'what was sent is not');
select is(pg_temp.devices('a'), 'a1', 'a device that is no more is forgotten (BR-23)');

select * from finish();
rollback;
