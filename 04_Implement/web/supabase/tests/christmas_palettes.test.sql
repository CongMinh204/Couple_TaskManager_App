-- The Christmas palettes and the switch for their snow (BR-38). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a7', 'noel-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b7', 'noel-b@test.local');
insert into public.users (id, email, display_name, time_zone) values
  ('00000000-0000-0000-0000-0000000000a7', 'noel-a@test.local', 'aiden', 'Asia/Saigon'),
  ('00000000-0000-0000-0000-0000000000b7', 'noel-b@test.local', 'Linh', 'Asia/Saigon');
insert into public.settings (user_id, palette) values
  ('00000000-0000-0000-0000-0000000000a7', 'jungle'),
  ('00000000-0000-0000-0000-0000000000b7', 'diner');

create function pg_temp.login(p_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;

select pg_temp.login('00000000-0000-0000-0000-0000000000a7');
select results_eq($$ select palette::text, snowfall from public.settings $$, $$ values ('jungle', true) $$,
  'the palette of before is kept, and it snows');
select lives_ok($$ update public.settings set palette = 'snowy' $$, 'A chooses Đêm tuyết');
select lives_ok($$ update public.settings set palette = 'knit' $$, 'A chooses Áo len');
select lives_ok($$ update public.settings set palette = 'yule', snowfall = false $$, 'A chooses Đêm Noel without snow');
select results_eq($$ select palette::text, snowfall from public.settings $$, $$ values ('yule', false) $$, 'that is saved');
select throws_ok($$ update public.settings set snowfall = null $$, '23502', null, 'it is either on or off');

reset role;
select results_eq(
  $$ select palette::text, snowfall from public.settings where user_id = '00000000-0000-0000-0000-0000000000b7' $$,
  $$ values ('diner', true) $$, 'the partner''s settings stay as they were');

select * from finish();
rollback;
