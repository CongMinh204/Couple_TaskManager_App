-- Tasks, series and sub-tasks (M3, BR-05, BR-12–BR-19). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a3', 'task-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b3', 'task-b@test.local'),
  ('00000000-0000-0000-0000-0000000000c3', 'task-c@test.local');
insert into public.users (id, email, display_name, time_zone) values
  ('00000000-0000-0000-0000-0000000000a3', 'task-a@test.local', 'aiden', 'Asia/Saigon'),
  ('00000000-0000-0000-0000-0000000000b3', 'task-b@test.local', 'Linh', 'Asia/Shanghai'),
  ('00000000-0000-0000-0000-0000000000c3', 'task-c@test.local', 'Châu', 'America/New_York');
update public.users set partner_id = '00000000-0000-0000-0000-0000000000b3' where id = '00000000-0000-0000-0000-0000000000a3';
update public.users set partner_id = '00000000-0000-0000-0000-0000000000a3' where id = '00000000-0000-0000-0000-0000000000b3';

create function pg_temp.login(p_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;
create temp table t_ids (name text primary key, id uuid);
grant all on t_ids to authenticated;

-- SDD 5.2.1 next due date ----------------------------------------------------
select is(private.next_due_date('daily', '2027-01-01', '2027-12-31'), '2028-01-01'::date, 'daily adds one day');
select is(private.next_due_date('weekly', '2027-01-01', '2027-02-26'), '2027-03-05'::date, 'weekly adds seven days');
select is(private.next_due_date('monthly', '2027-01-31', '2027-01-31'), '2027-02-28'::date, 'day 31 falls on 28 February (BR-14)');
select is(private.next_due_date('monthly', '2027-01-31', '2027-02-28'), '2027-03-31'::date, 'and returns to day 31 in March');
select is(private.next_due_date('monthly', '2028-01-30', '2028-01-30'), '2028-02-29'::date, 'leap year gives 29 February');
select is(private.next_due_date('monthly', '2027-12-15', '2027-12-15'), '2028-01-15'::date, 'December rolls into the next year');

-- UC-05: create a monthly series with sub-tasks ------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a3');
insert into t_ids select 'm1', (public.create_task(jsonb_build_object(
  'title', '  Đóng tiền nhà  ', 'due_date', '2027-01-31', 'is_all_day', false,
  'start_time', '09:00', 'end_time', '10:00', 'lead_minutes', 15, 'priority', 'high',
  'subtasks', jsonb_build_array(jsonb_build_object('title', 'Rút tiền'), jsonb_build_object('title', 'Chuyển khoản')),
  'recurrence', jsonb_build_object('repeat_type', 'monthly', 'max_count', 3)
)) ->> 'id')::uuid;

select is((select title from public.tasks where id = (select id from t_ids where name = 'm1')), 'Đóng tiền nhà', 'title is trimmed');
select is((select start_at from public.tasks where id = (select id from t_ids where name = 'm1')),
  '2027-01-31 02:00:00+00'::timestamptz, '09:00 in Asia/Saigon is stored as 02:00 UTC');
select is((select count(*)::int from public.subtasks where task_id = (select id from t_ids where name = 'm1')), 2, 'sub-tasks saved');

select is(public.toggle_subtask((select id from public.subtasks where title = 'Rút tiền'), true) ->> 'status', 'ok', 'owner ticks a sub-task');
select is((select status from public.tasks where id = (select id from t_ids where name = 'm1')), 'todo'::public.task_status,
  'ticking a sub-task does not complete the task (BR-16)');

-- UC-07: complete, next occurrence ------------------------------------------
insert into t_ids select 'm2', (public.complete_task((select id from t_ids where name = 'm1')) ->> 'next_id')::uuid;
select ok((select is_on_time from public.tasks where id = (select id from t_ids where name = 'm1')), 'completed before the due day is on time (BR-19)');
select is((select due_date from public.tasks where id = (select id from t_ids where name = 'm2')), '2027-02-28'::date, 'next occurrence on 28 February');
select is((select start_at from public.tasks where id = (select id from t_ids where name = 'm2')),
  '2027-02-28 02:00:00+00'::timestamptz, 'next occurrence keeps the local time');
select is((select count(*)::int from public.subtasks where task_id = (select id from t_ids where name = 'm2') and not is_done), 2,
  'sub-tasks are copied unticked (BR-15)');
select is((select priority from public.tasks where id = (select id from t_ids where name = 'm2')), 'high'::public.task_priority, 'fields are copied');

select is(public.uncomplete_task((select id from t_ids where name = 'm1')) ->> 'status', 'ok', 'a done task can be unticked');
select ok(public.complete_task((select id from t_ids where name = 'm1')) -> 'next_id' = 'null'::jsonb,
  're-ticking does not create a second occurrence');
select is((select count(*)::int from public.tasks where series_id = (select series_id from public.tasks where id = (select id from t_ids where name = 'm1'))),
  2, 'the series still has two occurrences');

insert into t_ids select 'm3', (public.complete_task((select id from t_ids where name = 'm2')) ->> 'next_id')::uuid;
select is((select due_date from public.tasks where id = (select id from t_ids where name = 'm3')), '2027-03-31'::date, 'third occurrence back on day 31');
select ok(public.complete_task((select id from t_ids where name = 'm3')) -> 'next_id' = 'null'::jsonb, 'the series ends after max_count (BR-13)');

-- Late completion -----------------------------------------------------------
insert into t_ids select 'late', (public.create_task(jsonb_build_object('title', 'Cũ', 'due_date', '2026-01-01')) ->> 'id')::uuid;
select public.complete_task((select id from t_ids where name = 'late'));
select ok(not (select is_on_time from public.tasks where id = (select id from t_ids where name = 'late')), 'completed after the due day is late');

-- Late completion of a series continues after today, not in the past ----------------
insert into t_ids select 'od', (public.create_task(jsonb_build_object(
  'title', 'Uống thuốc', 'due_date', '2026-01-15', 'recurrence', jsonb_build_object('repeat_type', 'daily'))) ->> 'id')::uuid;
insert into t_ids select 'od2', (public.complete_task((select id from t_ids where name = 'od')) ->> 'next_id')::uuid;
select is((select due_date from public.tasks where id = (select id from t_ids where name = 'od2')),
  (now() at time zone 'Asia/Saigon')::date + 1, 'an overdue daily task continues tomorrow');
insert into t_ids select 'om', (public.create_task(jsonb_build_object(
  'title', 'Trả thẻ tín dụng', 'due_date', '2025-01-31', 'recurrence', jsonb_build_object('repeat_type', 'monthly', 'max_count', 2))) ->> 'id')::uuid;
insert into t_ids select 'om2', (public.complete_task((select id from t_ids where name = 'om')) ->> 'next_id')::uuid;
select ok((select due_date > (now() at time zone 'Asia/Saigon')::date
             and extract(day from due_date) = least(31, extract(day from date_trunc('month', due_date) + interval '1 month - 1 day'))
           from public.tasks where id = (select id from t_ids where name = 'om2')),
  'an overdue monthly task continues after today on day 31 or the last day of the month');
select is((select occurrence_count from public.recurrences r join public.tasks t on t.series_id = r.id
           where t.id = (select id from t_ids where name = 'om2')), 2, 'skipped months do not count towards max_count');

-- UC-08 delete scopes -------------------------------------------------------
insert into t_ids select 'd1', (public.create_task(jsonb_build_object(
  'title', 'Tưới cây', 'due_date', '2027-05-01', 'recurrence', jsonb_build_object('repeat_type', 'daily'))) ->> 'id')::uuid;
select public.complete_task((select id from t_ids where name = 'd1'));
insert into t_ids select 'd2', id from public.tasks where title = 'Tưới cây' and status = 'todo';
select public.delete_task((select id from t_ids where name = 'd2'), 'this');
select is((select due_date from public.tasks where title = 'Tưới cây' and status = 'todo'), '2027-05-03'::date,
  '"Chỉ lần này" skips the occurrence and the series goes on');

select is(public.update_task((select id from public.tasks where title = 'Tưới cây' and status = 'todo'),
  jsonb_build_object('title', 'Tưới cây ban công'), 'series') ->> 'status', 'ok', 'edit the whole series');
select is((select title from public.tasks where due_date = '2027-05-03' and owner_id = '00000000-0000-0000-0000-0000000000a3'),
  'Tưới cây ban công', 'the series edit is applied');

select public.delete_task((select id from public.tasks where title = 'Tưới cây ban công' and status = 'todo'), 'series');
select is((select count(*)::int from public.tasks where title like 'Tưới cây%' and status = 'todo'), 0, '"Cả chuỗi" deletes not-done occurrences (BR-18)');
select is((select count(*)::int from public.tasks where title = 'Tưới cây' and status = 'done'), 1, 'done occurrences are kept');

-- BR-05: private tasks and the partner ---------------------------------------
insert into t_ids select 'priv', (public.create_task(jsonb_build_object(
  'title', 'Quà bí mật', 'due_date', '2027-02-14', 'is_private', true,
  'subtasks', jsonb_build_array(jsonb_build_object('title', 'Gói quà')))) ->> 'id')::uuid;
insert into public.labels (name, color) values ('Nhà', 'accent');
insert into t_ids select 'labelA', id from public.labels where name = 'Nhà';

select pg_temp.login('00000000-0000-0000-0000-0000000000b3');
select ok(exists (select 1 from public.tasks where id = (select id from t_ids where name = 'm2')), 'partner reads a shared task (BR-04)');
select ok(not exists (select 1 from public.tasks where id = (select id from t_ids where name = 'priv')), 'partner never reads a private task');
select ok(not exists (select 1 from public.subtasks where title = 'Gói quà'), 'nor its sub-tasks');
select is(public.complete_task((select id from t_ids where name = 'm2')) ->> 'status', 'not_found', 'partner cannot complete the task');
select is(public.delete_task((select id from t_ids where name = 'm2'), 'this') ->> 'status', 'not_found', 'partner cannot delete the task');
select throws_ok($$ insert into public.tasks (owner_id, title, due_date) values ('00000000-0000-0000-0000-0000000000b3', 'x', '2027-01-01') $$,
  '42501', null, 'tasks are not written directly');
select throws_ok(format($$ select public.create_task(jsonb_build_object('title', 'x', 'due_date', '2027-01-01', 'label_id', %L)) $$,
  (select id from t_ids where name = 'labelA')), '23503', null, 'a partner''s label cannot be used');

select pg_temp.login('00000000-0000-0000-0000-0000000000c3');
select is((select count(*)::int from public.tasks), 0, 'an unpaired user reads no one else''s tasks');

-- Local time across a DST change (America/New_York, 14 March 2027) --------------
insert into t_ids select 'w1', (public.create_task(jsonb_build_object(
  'title', 'Họp tuần', 'due_date', '2027-03-07', 'is_all_day', false, 'start_time', '09:00', 'end_time', '09:30',
  'recurrence', jsonb_build_object('repeat_type', 'weekly'))) ->> 'id')::uuid;
insert into t_ids select 'w2', (public.complete_task((select id from t_ids where name = 'w1')) ->> 'next_id')::uuid;
select is((select start_at from public.tasks where id = (select id from t_ids where name = 'w2')),
  '2027-03-14 13:00:00+00'::timestamptz, 'weekly occurrence stays at 09:00 local after DST starts');

-- Label removal keeps the task (D4) -----------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a3');
select public.update_task((select id from t_ids where name = 'm2'), jsonb_build_object('label_id', (select id from t_ids where name = 'labelA')));
delete from public.labels where id = (select id from t_ids where name = 'labelA');
select ok((select label_id is null from public.tasks where id = (select id from t_ids where name = 'm2')), 'deleting a label sets its tasks to no label');

set local role anon;
select throws_ok($$ select public.create_task('{}'::jsonb) $$, '42501', null, 'anon cannot call task functions');

select * from finish();
rollback;
