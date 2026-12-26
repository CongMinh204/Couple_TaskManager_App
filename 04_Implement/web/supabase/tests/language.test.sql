-- The language of the app, one per person. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a9', 'lang-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b9', 'lang-b@test.local');
insert into public.users (id, email, display_name, time_zone) values
  ('00000000-0000-0000-0000-0000000000a9', 'lang-a@test.local', 'aiden', 'Asia/Saigon'),
  ('00000000-0000-0000-0000-0000000000b9', 'lang-b@test.local', 'Linh', 'Europe/Berlin');
insert into public.settings (user_id) values ('00000000-0000-0000-0000-0000000000a9');

create function pg_temp.login(p_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;

select pg_temp.login('00000000-0000-0000-0000-0000000000a9');
select results_eq($$ select language from public.settings $$, $$ values ('vi') $$, 'an account of before is in Vietnamese');
select lives_ok($$ update public.settings set language = 'en' $$, 'A chooses English');
select throws_ok($$ update public.settings set language = 'fr' $$, '23514', null, 'there is no French');
select throws_ok($$ update public.settings set language = null $$, '23502', null, 'there is always a language');
select results_eq($$ select language from public.settings $$, $$ values ('en') $$, 'that is saved');

select pg_temp.login('00000000-0000-0000-0000-0000000000b9');
select lives_ok(
  $$ insert into public.settings (user_id, language) values ('00000000-0000-0000-0000-0000000000b9', 'de') $$,
  'a new account begins in the language of the visitor');
select results_eq($$ select language from public.settings $$, $$ values ('de') $$, 'B is in German, A''s choice is not shown');

reset role;
select results_eq(
  $$ select language from public.settings where user_id = '00000000-0000-0000-0000-0000000000a9' $$,
  $$ values ('en') $$, 'A''s language stays as it was');

select * from finish();
rollback;
