-- Somebody leaves for good: "Delete user" in Supabase takes everything of theirs, and the partner keeps what is the partner's
-- (BR-41). The steps are in the README, "Taking a person out". Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

create temp table people (name text primary key, id uuid, zone text);
insert into people values
  ('leaves', '00000000-0000-0000-0000-0000000002a1', 'Asia/Saigon'),
  ('stays', '00000000-0000-0000-0000-0000000002a2', 'Asia/Shanghai'),
  ('later', '00000000-0000-0000-0000-0000000002b1', 'Europe/Berlin');
grant select on people to authenticated;
insert into auth.users (id, email) select id, name || '@test.local' from people;
insert into public.users (id, email, display_name, time_zone) select id, name || '@test.local', name, zone from people;
insert into public.settings (user_id) select id from people;

create function pg_temp.login(p_name text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true)
  from people where name = p_name;
$$;

-- The two pair and fill every table: labels, tasks with steps, a private series, habits, sessions, one of them together,
-- a device, a picture, a wrong code and a nickname.
do $$
declare
  p record;
  v_code text;
  v_task uuid;
  v_label uuid;
  v_habit uuid;
begin
  perform pg_temp.login('leaves');
  v_code := public.create_invite() ->> 'code';
  perform pg_temp.login('stays');
  perform public.preview_invite('ZZZZZZ');
  perform public.pair_users(v_code);
  for p in select *, (now() at time zone zone)::date as today from people where name <> 'later' order by name loop
    perform pg_temp.login(p.name);
    insert into public.labels (name, color) values ('label', 'blue') returning id into v_label;
    v_task := (public.create_task(jsonb_build_object('title', 'open', 'due_date', p.today, 'is_all_day', true, 'lead_minutes', 0,
      'priority', 'medium', 'label_id', v_label, 'is_private', false, 'subtasks', jsonb_build_array(jsonb_build_object('title', 'step')))) ->> 'id')::uuid;
    perform public.complete_task((public.create_task(jsonb_build_object('title', 'secret', 'due_date', p.today, 'is_all_day', true, 'lead_minutes', 0,
      'priority', 'high', 'is_private', true, 'subtasks', jsonb_build_array(jsonb_build_object('title', 'hidden step')),
      'recurrence', jsonb_build_object('repeat_type', 'daily'))) ->> 'id')::uuid);
    insert into public.habits (name, icon, color, weekdays, daily_target, start_date)
      values ('habit', 'cup', 'blue', '{1,2,3,4,5,6,7}', 2, p.today) returning id into v_habit;
    perform public.check_in_habit(v_habit, p.today, 1);
    perform public.start_timer_session('focus', 25, v_task);
    if p.name = 'stays' then
      perform public.change_shared_session('join');
    end if;
    perform public.save_push_subscription('https://push.test/' || p.name, 'key', 'auth');
    insert into public.avatars (mime_type, image) values ('image/webp', '\x01');
    update public.settings set partner_nickname = 'my dear' where user_id = p.id;
    reset role;
    insert into public.pair_attempts (user_id) values (p.id);
  end loop;
end $$;

-- Every row of the app that names one of these ids, in whatever table it stands.
create function pg_temp.rows_with(p_words text[]) returns table (place text, line text) language plpgsql as $$
declare t record;
begin
  for t in select schemaname s, tablename n from pg_tables where schemaname in ('public', 'private') order by 1, 2 loop
    return query execute format('select %L::text, r::text from %I.%I r where exists (select 1 from unnest($1) w where strpos(r::text, w) > 0)', t.n, t.s, t.n) using p_words;
  end loop;
end $$;
create function pg_temp.ids_of(p_name text) returns text[] language sql as $$
  select array_agg(i.id::text) from people o, lateral (
    select o.id union all select id from public.tasks where owner_id = o.id union all select id from public.recurrences where owner_id = o.id
    union all select id from public.labels where owner_id = o.id union all select id from public.habits where owner_id = o.id
    union all select id from public.timer_sessions where owner_id = o.id) i
  where o.name = p_name
$$;
create temp table ids as select name, pg_temp.ids_of(name) || (name || '@test.local') as words from people where name <> 'later';
create temp table before as select i.name, r.* from ids i, lateral pg_temp.rows_with(i.words) r;

select is((select string_agg(distinct place, ' ' order by place) from before where name = 'leaves'),
  'avatars habit_logs habits labels pair_attempts pair_invites push_subscriptions recurrences settings shared_sessions subtasks tasks timer_sessions users',
  'the person who leaves has something in every table');
select is((select string_agg(distinct place, ' ' order by place) from before where name = 'stays'),
  (select string_agg(distinct place, ' ' order by place) from before where name = 'leaves'), 'and so has the partner');

-- As Supabase does it: its sign-in service deletes the row, and that service looks for names in its own schema.
set local search_path = auth;
delete from auth.users where id = '00000000-0000-0000-0000-0000000002a1';
set local search_path = "$user", public, extensions;

select is((select count(*)::int from auth.users where email = 'leaves@test.local'), 0, 'the account is gone');
select is((select string_agg(distinct r.place, ' ') from ids i, lateral pg_temp.rows_with(i.words) r where i.name = 'leaves'), null,
  'nothing of the person is left in any table');

-- What changed for the partner: no partner any more, and nothing else but the used code of the person who left.
create temp table after as select r.* from ids i, lateral pg_temp.rows_with(i.words) r where i.name = 'stays';
select is((select string_agg(distinct b.place, ' ' order by b.place) from before b where b.name = 'stays'
    and not exists (select 1 from after a where a.place = b.place and a.line = b.line)),
  'pair_invites settings shared_sessions users', 'the partner''s tasks, habits, sessions, device and picture are as they were');
select is((select partner_id from public.users where email = 'stays@test.local'), null, 'the partner is alone');
select is((select partner_nickname from public.settings s join people p on p.id = s.user_id where p.name = 'stays'), null,
  'the nickname went with the person');

-- The partner goes on, and can pair with somebody else.
select pg_temp.login('stays');
select is((select count(*)::int from public.tasks), 3, 'the partner sees only their own tasks');
select is((select count(*)::int from public.users), 1, 'and only themselves');
create temp table t_code as select public.create_invite() ->> 'code' as code;
grant select on t_code to authenticated;
select pg_temp.login('later');
select is(public.pair_users((select code from t_code)) ->> 'status', 'ok', 'somebody else pairs with the partner');
reset role;

-- The same Google account may come back: it starts from nothing.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000002a3', 'leaves@test.local');
insert into public.users (id, email, display_name, time_zone) values ('00000000-0000-0000-0000-0000000002a3', 'leaves@test.local', 'back', 'UTC');
select is((select count(*)::int from public.users where email = 'leaves@test.local'), 1, 'the same address can sign in again');
select is((select count(*)::int from public.tasks where owner_id = '00000000-0000-0000-0000-0000000002a3'), 0, 'and starts with nothing');

select * from finish();
rollback;
