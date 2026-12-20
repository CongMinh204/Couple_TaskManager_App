-- Pairing functions (M2, BR-39 to BR-42). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'pair-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'pair-b@test.local'),
  ('00000000-0000-0000-0000-0000000000c1', 'pair-c@test.local');
insert into public.users (id, email, display_name, time_zone) values
  ('00000000-0000-0000-0000-0000000000a1', 'pair-a@test.local', 'aiden', 'Asia/Saigon'),
  ('00000000-0000-0000-0000-0000000000b1', 'pair-b@test.local', 'Linh', 'Asia/Shanghai'),
  ('00000000-0000-0000-0000-0000000000c1', 'pair-c@test.local', 'Châu', 'UTC');

create function pg_temp.login(p_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;

-- UC-39: A creates a code ---------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
create temp table t_codes (name text primary key, code text);
grant all on t_codes to authenticated;

insert into t_codes select 'a1', create_invite() ->> 'code';
select matches((select code from t_codes where name = 'a1'), '^[A-HJ-NP-Z2-9]{6}$', 'code has 6 allowed characters');
select ok(
  (select expires_at between now() + interval '23 hours 59 minutes' and now() + interval '24 hours 1 minute'
   from public.pair_invites where code = (select code from t_codes where name = 'a1')),
  'code is valid for 24 hours');

select is(ensure_invite() ->> 'code', (select code from t_codes where name = 'a1'), 'ensure_invite returns the active code');
select is((select count(*)::int from public.pair_invites where used_at is null and expires_at > now()), 1, 'ensure_invite does not open a second code');
insert into t_codes select 'a2', create_invite() ->> 'code';
select is(
  (select count(*)::int from public.pair_invites where inviter_id = auth.uid() and used_at is null and expires_at > now()),
  1, 'creating a new code closes the older one');
select throws_ok($$ insert into public.pair_invites (code, inviter_id, expires_at) values ('AAAAAA', auth.uid(), now()) $$,
  '42501', null, 'codes cannot be inserted directly');

-- Own code is refused (MSG24) ------------------------------------------------
select is(preview_invite((select code from t_codes where name = 'a2')) ->> 'status', 'MSG24', 'own code is refused');

-- B: old code, wrong code, then the right one -----------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
select is(preview_invite((select code from t_codes where name = 'a1')) ->> 'status', 'MSG24', 'closed code is refused');
select is(preview_invite('ZZZZZZ') ->> 'status', 'MSG24', 'unknown code is refused');
select is((select count(*)::int from public.pair_attempts), 2, 'wrong codes are counted');

select is(
  preview_invite(lower((select code from t_codes where name = 'a2'))) #>> '{partner,display_name}',
  'aiden', 'preview accepts lower case and returns the inviter');
select is((select partner_id from public.users where id = auth.uid()), null, 'preview does not pair');

select throws_ok($$ update public.users set partner_id = null where id = auth.uid() $$,
  '42501', null, 'partner_id cannot be written directly');

select is(pair_users((select code from t_codes where name = 'a2')) ->> 'status', 'ok', 'B pairs with A');
reset role;
select is((select partner_id from public.users where id = '00000000-0000-0000-0000-0000000000a1'),
  '00000000-0000-0000-0000-0000000000b1'::uuid, 'A points to B');
select is((select partner_id from public.users where id = '00000000-0000-0000-0000-0000000000b1'),
  '00000000-0000-0000-0000-0000000000a1'::uuid, 'B points to A');
select isnt((select used_at from public.pair_invites where code = (select code from t_codes where name = 'a2')),
  null, 'code is marked used');

-- C cannot use the used code, nor pair with someone already paired ----------
select pg_temp.login('00000000-0000-0000-0000-0000000000c1');
select is(pair_users((select code from t_codes where name = 'a2')) ->> 'status', 'MSG24', 'used code is refused');
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select is(create_invite() ->> 'status', 'MSG25', 'a paired user cannot create a code');
select is((select count(*)::int from public.users), 2, 'paired: A sees A and B');

-- Unpair ------------------------------------------------------------------
select is(unpair_users() ->> 'status', 'ok', 'A unpairs');
select is((select count(*)::int from public.users), 1, 'after unpairing A sees only own profile');
reset role;
select is((select count(*)::int from public.users where partner_id is not null and email like 'pair-%@test.local'), 0, 'both links removed');

-- Lock after 5 wrong codes in 15 minutes -----------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000c1');
-- C already has 1 wrong code (the used code above); 3 more make 4.
select preview_invite('ZZZZZ2'), preview_invite('ZZZZZ3'), preview_invite('ZZZZZ4');
select is(preview_invite('ZZZZZ6') ->> 'status', 'MSG24', '5th wrong code is still MSG24');
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
insert into t_codes select 'a3', create_invite() ->> 'code';
select pg_temp.login('00000000-0000-0000-0000-0000000000c1');
select is(pair_users((select code from t_codes where name = 'a3')) ->> 'status', 'MSG26', 'locked even with a right code');

-- Anonymous callers ----------------------------------------------------------
reset role;
set local role anon;
select throws_ok($$ select public.create_invite() $$, '42501', null, 'anon cannot call pairing functions');

select * from finish();
rollback;
