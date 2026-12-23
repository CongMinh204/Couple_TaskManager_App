-- Habits and their checks (BR-04, BR-27–BR-31). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a5', 'habit-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b5', 'habit-b@test.local'),
  ('00000000-0000-0000-0000-0000000000c5', 'habit-c@test.local');
-- The first two never share a day: their zones are 25 hours apart.
insert into public.users (id, email, display_name, time_zone) values
  ('00000000-0000-0000-0000-0000000000a5', 'habit-a@test.local', 'aiden', 'Pacific/Kiritimati'),
  ('00000000-0000-0000-0000-0000000000b5', 'habit-b@test.local', 'Linh', 'Pacific/Pago_Pago'),
  ('00000000-0000-0000-0000-0000000000c5', 'habit-c@test.local', 'Châu', 'America/New_York');
update public.users set partner_id = '00000000-0000-0000-0000-0000000000b5' where id = '00000000-0000-0000-0000-0000000000a5';
update public.users set partner_id = '00000000-0000-0000-0000-0000000000a5' where id = '00000000-0000-0000-0000-0000000000b5';

create function pg_temp.login(p_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;
create temp table t_ids (name text primary key, id uuid);
grant all on t_ids to authenticated;
create function pg_temp.id_of(p_name text) returns uuid language sql as $$ select id from t_ids where name = p_name $$;
-- A day in the owner's zone, counted from today.
create function pg_temp.day(p_offset integer) returns date language sql as $$
  select (now() at time zone 'Pacific/Kiritimati')::date + p_offset;
$$;
-- Says "ok", which pg_prove would read as one more test: a call of its own goes in count().
create function pg_temp.check_in(p_name text, p_offset integer, p_delta integer default 1) returns text language sql as $$
  select public.check_in_habit(pg_temp.id_of(p_name), pg_temp.day(p_offset), p_delta) ->> 'status';
$$;
create function pg_temp.checks(p_name text, p_offset integer) returns integer language sql as $$
  select count::integer from public.habit_logs where habit_id = pg_temp.id_of(p_name) and log_date = pg_temp.day(p_offset);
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
create function pg_temp.add(p_name text, p_target integer default 1, p_weekdays smallint[] default '{1,2,3,4,5,6,7}',
  p_icon text default 'droplet', p_color text default 'accent', p_unit text default null) returns void language sql as $$
  with h as (
    insert into public.habits (name, icon, color, weekdays, daily_target, unit, start_date)
    values (p_name, p_icon, p_color, p_weekdays, p_target, p_unit, pg_temp.day(-10))
    returning id
  )
  insert into t_ids select p_name, id from h;
$$;

-- UC-27 ----------------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a5');
select lives_ok($$ select pg_temp.add('Uống nước', 8, p_unit => 'ly') $$, 'the owner adds a habit');
select pg_temp.add('Thiền');
select is((select array_agg(owner_id) from public.habits where id in (select id from t_ids)),
  array['00000000-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-0000000000a5']::uuid[], 'habits belong to who adds them');
select throws_ok($$ select pg_temp.add('  ') $$, '23514', null, 'a name is required (MSG02)');
select throws_ok($$ select pg_temp.add('Không', 0) $$, '23514', null, 'the target is at least 1');
select throws_ok($$ select pg_temp.add('Không', p_weekdays => '{}') $$, '23514', null, 'at least one weekday');
select throws_ok($$ select pg_temp.add('Không', p_weekdays => '{1,8}') $$, '23514', null, 'weekdays are 1 to 7');
select throws_ok($$ select pg_temp.add('Không', p_weekdays => '{1,null}') $$, '23514', null, 'and nothing else');
select throws_ok($$ select pg_temp.add('Không', p_icon => 'x') $$, '23514', null, 'only the icons of the form');
select throws_ok($$ select pg_temp.add('Không', p_color => '#ff0000') $$, '23514', null, 'only the colours of the palette');
select is(pg_temp.rows_changed($$ insert into public.habits (owner_id, name, icon, color, weekdays, daily_target, start_date)
  values ('00000000-0000-0000-0000-0000000000b5', 'Của Linh', 'moon', 'ink', '{1}', 1, current_date) $$), 0::bigint,
  'nobody adds a habit for the partner');
select is(pg_temp.rows_changed($$ update public.habits set daily_target = 6 where id = pg_temp.id_of('Uống nước') $$), 1::bigint, 'the owner edits a habit');

-- UC-28 ----------------------------------------------------------------------
select is(pg_temp.check_in('Uống nước', 0), 'ok', 'a check for today, in the owner''s zone (BR-28)');
select count(pg_temp.check_in('Uống nước', 0)) from generate_series(1, 7);
select is(pg_temp.checks('Uống nước', 0), 8, 'checks add up and may pass the target (BR-27)');
select is(pg_temp.check_in('Uống nước', 0, -1), 'ok', 'a check can be taken back');
select is(pg_temp.checks('Uống nước', 0), 7, 'one less');
select count(pg_temp.check_in('Uống nước', 0, -100));
select is(pg_temp.checks('Uống nước', 0), null, 'a day without checks has no row');
select count(pg_temp.check_in('Uống nước', 0, 5000));
select is(pg_temp.checks('Uống nước', 0), 999, 'a count stops at 999');
select is(pg_temp.check_in('Uống nước', 1), 'refused', 'not tomorrow');
select is(public.check_in_habit(gen_random_uuid(), current_date, 1) ->> 'status', 'not_found', 'an unknown habit');

-- UC-30 ----------------------------------------------------------------------
select is(pg_temp.check_in('Uống nước', -10), 'ok', 'a past day back to the start date (BR-30)');
select is(pg_temp.check_in('Uống nước', -11), 'refused', 'nothing before it');
select is((select logs from public.habit_history where id = pg_temp.id_of('Uống nước')),
  jsonb_build_object(pg_temp.day(-10)::text, 1, pg_temp.day(0)::text, 999), 'the history has every day of the habit');
select is((select logs from public.habit_history where id = pg_temp.id_of('Thiền')), '{}'::jsonb, 'also of a habit without checks');

-- UC-31 ----------------------------------------------------------------------
select is(pg_temp.rows_changed($$ update public.habits set is_archived = true where id = pg_temp.id_of('Thiền') $$), 1::bigint, 'the owner archives a habit');
select is(pg_temp.check_in('Thiền', 0), 'refused', 'no checks while it is archived');
select pg_temp.rows_changed($$ update public.habits set is_archived = false where id = pg_temp.id_of('Thiền') $$);
select is(pg_temp.check_in('Thiền', 0), 'ok', 'but again after it is restored (BR-31)');

-- The partner reads only (BR-04) -----------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000b5');
select is((select count(*)::integer from public.habit_history where id in (select id from t_ids)), 2, 'the partner sees the habits');
select is(pg_temp.checks('Uống nước', -10), 1, 'and their checks');
select is(pg_temp.check_in('Thiền', -1), 'not_found', 'but cannot check in');
select is(pg_temp.rows_changed($$ update public.habits set name = 'x' $$), 0::bigint, 'edit');
select is(pg_temp.rows_changed($$ delete from public.habits $$), 0::bigint, 'or delete');

select pg_temp.login('00000000-0000-0000-0000-0000000000c5');
select is((select count(*)::integer from public.habit_history) + (select count(*)::integer from public.habits)
  + (select count(*)::integer from public.habit_logs), 0, 'other people see nothing');

-- UC-32 ----------------------------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a5');
select is(pg_temp.rows_changed($$ update public.habit_logs set count = 5 $$), 0::bigint, 'checks are not changed directly');
select is(pg_temp.rows_changed($$ insert into public.habit_logs (habit_id, owner_id, log_date, count)
  values (pg_temp.id_of('Thiền'), '00000000-0000-0000-0000-0000000000a5', '2030-01-01', 1) $$), 0::bigint, 'nor added');
select is(pg_temp.rows_changed($$ delete from public.habits where id = pg_temp.id_of('Uống nước') $$), 1::bigint, 'the owner deletes a habit');
select is((select count(*)::integer from public.habit_logs where habit_id = pg_temp.id_of('Uống nước')), 0, 'and its checks');

select set_config('request.jwt.claims', '', true);
select throws_ok($$ select public.check_in_habit(gen_random_uuid(), current_date, 1) $$, '42501', null, 'signed out: refused');
set local role anon;
select throws_ok($$ select public.check_in_habit(gen_random_uuid(), current_date, 1) $$, '42501', null, 'anon cannot call the function');

select * from finish();
rollback;
