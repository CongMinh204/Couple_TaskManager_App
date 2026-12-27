-- Three couples at the same time, everybody in another time zone: each person has what is theirs, what their partner shares,
-- and nothing of the other couples (BR-15, BR-20, BR-41). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

create temp table people (name text primary key, id uuid, partner text, zone text, lang text);
insert into people values
  ('a1', '00000000-0000-0000-0000-0000000001a1', 'a2', 'Asia/Saigon', 'vi'),
  ('a2', '00000000-0000-0000-0000-0000000001a2', 'a1', 'Asia/Shanghai', 'vi'),
  ('b1', '00000000-0000-0000-0000-0000000001b1', 'b2', 'Europe/Berlin', 'de'),
  ('b2', '00000000-0000-0000-0000-0000000001b2', 'b1', 'Europe/London', 'en'),
  ('c1', '00000000-0000-0000-0000-0000000001c1', 'c2', 'America/New_York', 'en'),
  ('c2', '00000000-0000-0000-0000-0000000001c2', 'c1', 'Australia/Sydney', 'en');
grant select on people to authenticated;
insert into auth.users (id, email) select id, name || '@test.local' from people;
insert into public.users (id, email, display_name, time_zone) select id, name || '@test.local', name, zone from people;
insert into public.settings (user_id, language) select id, lang from people;

create function pg_temp.login(p_name text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true)
  from people where name = p_name;
$$;
-- The names of the owners.
create function pg_temp.names(p_ids uuid[]) returns text language sql stable as $$
  select coalesce(string_agg(name, ' ' order by name), '') from people, unnest(p_ids) as i (id) where i.id = people.id
$$;

-- All three pair, then each makes the same things: a task for now, a private one, a habit, a running session, a device.
do $$
declare
  p record;
  v_code text;
  v_task uuid;
  v_label uuid;
  v_habit uuid;
begin
  for p in select * from people where partner > name order by name loop
    perform pg_temp.login(p.name);
    v_code := public.create_invite() ->> 'code';
    perform pg_temp.login(p.partner);
    perform public.pair_users(v_code);
    reset role;
  end loop;
  for p in select *, (now() at time zone zone)::date as today, to_char(now() at time zone zone, 'HH24:MI') as clock from people order by name loop
    perform pg_temp.login(p.name);
    insert into public.labels (name, color) values (p.name || ' label', 'blue') returning id into v_label;
    v_task := (public.create_task(jsonb_build_object('title', p.name || ' open', 'due_date', p.today, 'is_all_day', true, 'lead_minutes', 0,
      'priority', 'medium', 'label_id', v_label, 'is_private', false, 'subtasks', jsonb_build_array(jsonb_build_object('title', 'step')))) ->> 'id')::uuid;
    perform public.create_task(jsonb_build_object('title', p.name || ' secret', 'due_date', p.today, 'is_all_day', true, 'lead_minutes', 0,
      'priority', 'medium', 'is_private', true, 'subtasks', jsonb_build_array(jsonb_build_object('title', 'hidden step')),
      'recurrence', jsonb_build_object('repeat_type', 'daily')));
    insert into public.habits (name, icon, color, weekdays, daily_target, reminder_time, start_date)
      values (p.name || ' habit', 'cup', 'blue', '{1,2,3,4,5,6,7}', 2, p.clock::time, p.today) returning id into v_habit;
    perform public.check_in_habit(v_habit, p.today, 1);
    perform public.start_timer_session('focus', 25, v_task);
    perform public.save_push_subscription('https://push.test/' || p.name, 'key', 'auth');
    update public.settings set all_day_reminder_time = p.clock::time where user_id = p.id;
    reset role;
  end loop;
end;
$$;

-- What everybody sees ---------------------------------------------------------
create temp table seen (name text, what text, who text);
grant insert on seen to authenticated;
do $$
declare
  p record;
begin
  for p in select * from people order by name loop
    perform pg_temp.login(p.name);
    insert into seen
      select p.name, 'users', pg_temp.names(array(select id from public.users))
      union all select p.name, 'tasks', (select string_agg(title, ', ' order by title) from public.tasks)
      union all select p.name, 'subtasks', (select count(*)::text from public.subtasks)
      union all select p.name, 'rules', pg_temp.names(array(select owner_id from public.recurrences))
      union all select p.name, 'labels', pg_temp.names(array(select owner_id from public.labels))
      union all select p.name, 'habits', pg_temp.names(array(select owner_id from public.habits))
      union all select p.name, 'checks', pg_temp.names(array(select h.owner_id from public.habit_logs l join public.habits h on h.id = l.habit_id))
      union all select p.name, 'days', pg_temp.names(array(select h.owner_id from public.habit_history h, jsonb_object_keys(h.logs)))
      union all select p.name, 'sessions', pg_temp.names(array(select owner_id from public.timer_sessions))
      union all select p.name, 'partner''s session', (select public.partner_timer_session() #>> '{task,title}')
      union all select p.name, 'settings', pg_temp.names(array(select user_id from public.settings))
      union all select p.name, 'devices', pg_temp.names(array(select user_id from public.push_subscriptions));
    reset role;
  end loop;
end;
$$;
-- Who saw something else than this, and what.
create function pg_temp.others_than(p_what text, p_want text) returns text language plpgsql as $$
declare
  v text;
begin
  execute format('select string_agg(s.name || '': '' || coalesce(s.who, ''nothing''), '' | '' order by s.name) from seen s join people p using (name)
    where s.what = %L and s.who is distinct from (%s)', p_what, p_want) into v;
  return v;
end;
$$;
select is(count(*), 72::bigint, 'six people looked at twelve things') from seen;
select is(pg_temp.others_than(what, $$ least(p.name, p.partner) || ' ' || greatest(p.name, p.partner) $$), null, what || ': of the two of the couple')
from unnest(array['users', 'labels', 'habits', 'checks', 'days']) as w (what);
select is(pg_temp.others_than(what, 'p.name'), null, what || ': only one''s own')
from unnest(array['settings', 'devices', 'sessions', 'rules']) as w (what);
select is(pg_temp.others_than('tasks', $$ (select string_agg(t, ', ' order by t) from unnest(array[p.name || ' open', p.name || ' secret', p.partner || ' open']) as x (t)) $$),
  null, 'tasks: one''s own, and those of the partner that are not private');
select is(pg_temp.others_than('subtasks', $$ '3' $$), null, 'subtasks: of these three tasks');
select is(pg_temp.others_than('partner''s session', $$ p.partner || ' open' $$), null, 'the running session is that of the partner');

-- Nobody changes anything of somebody else, the partner's neither -------------
create function pg_temp.everything() returns table (name text, state text) language sql as $$
  select p.name, md5(concat(
    (select string_agg(t::text, '' order by t.id) from public.tasks t where t.owner_id = p.id),
    (select string_agg(s::text, '' order by s.id) from public.subtasks s join public.tasks t on t.id = s.task_id where t.owner_id = p.id),
    (select string_agg(r::text, '' order by r.id) from public.recurrences r where r.owner_id = p.id),
    (select string_agg(l::text, '' order by l.id) from public.labels l where l.owner_id = p.id),
    (select string_agg(h::text, '' order by h.id) from public.habits h where h.owner_id = p.id),
    (select string_agg(g::text, '' order by g.log_date) from public.habit_logs g join public.habits h on h.id = g.habit_id where h.owner_id = p.id),
    (select string_agg(s::text, '' order by s.id) from public.timer_sessions s where s.owner_id = p.id),
    (select string_agg(s::text, '') from public.settings s where s.user_id = p.id),
    (select string_agg(d::text, '') from public.push_subscriptions d where d.user_id = p.id),
    (select u::text from public.users u where u.id = p.id)))
  from people p
$$;
create temp table before as select * from pg_temp.everything();
create temp table targets as
  select t.owner_id, 'task' as kind, t.id from public.tasks t union all select owner_id, 'habit', id from public.habits
  union all select owner_id, 'session', id from public.timer_sessions union all select owner_id, 'label', id from public.labels
  union all select t.owner_id, 'subtask', s.id from public.subtasks s join public.tasks t on t.id = s.task_id;
grant select on targets to authenticated;
do $$
declare
  p record;
  v_sql text;
  n integer := 0;
begin
  for p in select me.name, t.kind, t.id, other.name as other, (now() at time zone other.zone)::date as today
    from people me join people other on other.name <> me.name join targets t on t.owner_id = other.id loop
    perform pg_temp.login(p.name);
    foreach v_sql in array case p.kind
      when 'task' then array['select public.complete_task(%1$L)', 'select public.uncomplete_task(%1$L)', 'select public.delete_task(%1$L, ''series'')',
        'select public.update_task(%1$L, ''{"title": "x"}'', ''series'')', 'update public.tasks set title = ''x'' where id = %1$L', 'delete from public.tasks where id = %1$L']
      when 'habit' then array['select public.check_in_habit(%1$L, %2$L, 1)', 'update public.habits set name = ''x'' where id = %1$L', 'delete from public.habits where id = %1$L',
        'insert into public.habit_logs (habit_id, log_date, count) values (%1$L, %2$L, 5)']
      when 'session' then array['select public.change_timer_session(%1$L, ''stop'')', 'select public.move_timer_session(%1$L, null)', 'delete from public.timer_sessions where id = %1$L']
      when 'label' then array['update public.labels set name = ''x'' where id = %1$L', 'delete from public.labels where id = %1$L']
      when 'subtask' then array['select public.toggle_subtask(%1$L, true)', 'delete from public.subtasks where id = %1$L'] end
    loop
      begin
        execute format(v_sql, p.id, p.today);
      exception when others then
        null; -- refused with an error: as good as a refusal without one
      end;
      n := n + 1;
    end loop;
    perform public.delete_push_subscription('https://push.test/' || p.other);
    reset role;
  end loop;
  perform set_config('test.tries', n::text, true);
end;
$$;
select is(current_setting('test.tries'), '750', 'everybody tried everything with the things of the other five');
select is((select string_agg(b.name, ' ' order by b.name) from before b join pg_temp.everything() e using (name) where b.state <> e.state), null, 'nothing of anybody changed');

-- The reminders of all six at the same moment ----------------------------------
update public.tasks set updated_at = now() - interval '1 hour';
update public.habits set created_at = now() - interval '1 hour';
create temp table due as select r ->> 'language' as lang, coalesce(r #>> '{task,title}', r #>> '{habit,name}') as what, r -> 'devices' as devices
  from jsonb_array_elements(public.take_due_reminders()) as r;
select is(count(*), 18::bigint, 'two tasks and a habit of each are due') from due;
select is((select string_agg(what, ', ') from due join people p on p.name = left(what, 2)
    where jsonb_array_length(devices) <> 1 or devices #>> '{0,endpoint}' <> 'https://push.test/' || p.name or due.lang <> p.lang), null,
  'each goes to the device of its owner alone, in the language of its owner');

-- One couple ends -----------------------------------------------------------------
select pg_temp.login('b1');
select public.unpair_users();
select is((select string_agg(title, ', ' order by title) from public.tasks), 'b1 open, b1 secret', 'b1 has only their own tasks');
select is(public.partner_timer_session(), null, 'and sees no session');
select pg_temp.login('b2');
select is((select string_agg(title, ', ' order by title) from public.tasks), 'b2 open, b2 secret', 'so does b2');
select pg_temp.login('a1');
select is((select string_agg(title, ', ' order by title) from public.tasks), 'a1 open, a1 secret, a2 open', 'for the first couple nothing changed');
select pg_temp.login('c2');
select is((select string_agg(title, ', ' order by title) from public.tasks), 'c1 open, c2 open, c2 secret', 'nor for the third');

-- Nobody signed in, nothing at all ---------------------------------------------
reset role;
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok('select count(*) from public.' || t, '42501', null, 'signed out: no ' || t)
from unnest(array['tasks', 'habits', 'timer_sessions', 'push_subscriptions']) as x (t);
reset role;

select * from finish();
rollback;
