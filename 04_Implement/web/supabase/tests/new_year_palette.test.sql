-- The New Year palette and the switch for its fireworks (BR-38). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a8', 'newyear-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b8', 'newyear-b@test.local');
insert into public.users (id, email, display_name, time_zone) values
  ('00000000-0000-0000-0000-0000000000a8', 'newyear-a@test.local', 'aiden', 'Asia/Saigon'),
  ('00000000-0000-0000-0000-0000000000b8', 'newyear-b@test.local', 'Linh', 'Asia/Saigon');
insert into public.settings (user_id, palette) values
  ('00000000-0000-0000-0000-0000000000a8', 'snowy'),
  ('00000000-0000-0000-0000-0000000000b8', 'yule');

create function pg_temp.login(p_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;

select pg_temp.login('00000000-0000-0000-0000-0000000000a8');
select results_eq($$ select palette::text, fireworks from public.settings $$, $$ values ('snowy', true) $$,
  'the palette of before is kept, and there are fireworks');
select lives_ok($$ update public.settings set palette = 'newyear' $$, 'A chooses Năm mới');
select lives_ok($$ update public.settings set fireworks = false $$, 'without fireworks');
select results_eq($$ select palette::text, fireworks from public.settings $$, $$ values ('newyear', false) $$, 'that is saved');
select throws_ok($$ update public.settings set fireworks = null $$, '23502', null, 'it is either on or off');

reset role;
select results_eq(
  $$ select palette::text, fireworks from public.settings where user_id = '00000000-0000-0000-0000-0000000000b8' $$,
  $$ values ('yule', true) $$, 'the partner''s settings stay as they were');

select * from finish();
rollback;
