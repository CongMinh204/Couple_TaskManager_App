-- RLS and constraint tests for users and settings (M1). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

-- Two people who have signed in with Google.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'rls-a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'rls-b@test.local');

create function pg_temp.login(p_id uuid, p_email text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'email', p_email, 'role', 'authenticated')::text, true);
$$;

-- A bootstraps own profile -------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-00000000000a', 'rls-a@test.local');

select lives_ok(
  $$ insert into public.users (id, email, display_name, time_zone)
     values ('00000000-0000-0000-0000-00000000000a', 'rls-a@test.local', 'aiden', 'Asia/Saigon') $$,
  'A creates own profile');
select lives_ok(
  $$ insert into public.settings (user_id) values ('00000000-0000-0000-0000-00000000000a') $$,
  'A creates own settings');
select results_eq(
  $$ select palette::text, week_start::int, default_lead_minutes, all_day_reminder_time::text,
            pomodoro_minutes::int, short_break_minutes::int, long_break_minutes::int, auto_start_next
     from public.settings $$,
  $$ values ('olive', 1, 15, '09:00:00', 25, 5, 15, false) $$,
  'defaults follow BR-02');
select throws_ok(
  $$ insert into public.users (id, email, display_name, time_zone)
     values ('00000000-0000-0000-0000-00000000000b', 'rls-b@test.local', 'x', 'UTC') $$,
  '42501', null, 'A cannot create a profile for B');
select throws_ok(
  $$ update public.users set partner_id = '00000000-0000-0000-0000-00000000000b'
     where id = '00000000-0000-0000-0000-00000000000a' $$,
  '42501', null, 'A cannot set partner_id directly');
select throws_ok(
  $$ update public.users set time_zone = 'Mars/Olympus' where id = '00000000-0000-0000-0000-00000000000a' $$,
  '22023', null, 'unknown time zone is rejected');
select throws_ok(
  $$ update public.settings set pomodoro_minutes = 181 $$,
  '23514', null, 'pomodoro above 180 minutes is rejected');
select throws_ok(
  $$ update public.settings set default_lead_minutes = 7 $$,
  '23514', null, 'lead time outside the allowed list is rejected');

-- B bootstraps, with a forged email --------------------------------------
select pg_temp.login('00000000-0000-0000-0000-00000000000b', 'rls-b@test.local');
select throws_ok(
  $$ insert into public.users (id, email, display_name, time_zone)
     values ('00000000-0000-0000-0000-00000000000b', 'someone@else.com', 'Linh', 'Asia/Shanghai') $$,
  '42501', null, 'email must match the signed-in Google account');
insert into public.users (id, email, display_name, time_zone)
  values ('00000000-0000-0000-0000-00000000000b', 'rls-b@test.local', 'Linh', 'Asia/Shanghai');
insert into public.settings (user_id, palette) values ('00000000-0000-0000-0000-00000000000b', 'diner');

-- Not paired: nobody sees the other -----------------------------------------
select pg_temp.login('00000000-0000-0000-0000-00000000000a', 'rls-a@test.local');
select is((select count(*)::int from public.users), 1, 'unpaired: A sees only own profile');
select is((select count(*)::int from public.settings), 1, 'A sees only own settings');

-- Pair them (as the pairing functions will in M2) ----------------------------
reset role;
update public.users set partner_id = '00000000-0000-0000-0000-00000000000b' where id = '00000000-0000-0000-0000-00000000000a';
update public.users set partner_id = '00000000-0000-0000-0000-00000000000a' where id = '00000000-0000-0000-0000-00000000000b';

select pg_temp.login('00000000-0000-0000-0000-00000000000a', 'rls-a@test.local');
select is((select count(*)::int from public.users), 2, 'paired: A sees own and partner profile');
select is((select count(*)::int from public.settings), 1, 'paired: settings stay private');

update public.users set display_name = 'hacked' where id = '00000000-0000-0000-0000-00000000000b';
update public.settings set palette = 'olive' where user_id = '00000000-0000-0000-0000-00000000000b';
reset role;
select is((select display_name from public.users where id = '00000000-0000-0000-0000-00000000000b'), 'Linh',
  'A cannot rename the partner');
select is((select palette::text from public.settings where user_id = '00000000-0000-0000-0000-00000000000b'), 'diner',
  'A cannot change the partner''s settings');

-- Anonymous visitors see nothing ------------------------------------------
set local role anon;
select throws_ok($$ select * from public.users $$, '42501', null, 'anon cannot read users');
select throws_ok($$ select * from public.settings $$, '42501', null, 'anon cannot read settings');

select * from finish();
rollback;
