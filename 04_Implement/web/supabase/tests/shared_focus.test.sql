-- "Học cùng": a focus session of both at once (README, "Added 02/01/2027"). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(87);

-- It is noon where the two live, whenever this runs: the cycle counts the sessions of a day.
create temp table people (name text primary key, id uuid, zone text);
insert into people
select name, id, 'Etc/GMT' || case when h > 0 then '-' || h when h < 0 then '+' || -h else '' end
from (values ('aiden', '00000000-0000-0000-0000-0000000003a1'::uuid), ('linh', '00000000-0000-0000-0000-0000000003a2'),
  ('single', '00000000-0000-0000-0000-0000000003b1')) p (name, id),
  lateral (select 12 - extract(hour from now() at time zone 'UTC')::int as h) o;
insert into auth.users (id, email) select id, name || '@test.local' from people;
insert into public.users (id, email, display_name, time_zone) select id, name || '@test.local', name, zone from people;
insert into public.settings (user_id) select id from people;
update public.settings set pomodoro_minutes = 30, short_break_minutes = 7, long_break_minutes = 20
where user_id = (select id from people where name = 'aiden');
update public.users u set partner_id = o.id from people p, people o
where u.id = p.id and p.name <> o.name and 'single' not in (p.name, o.name);
insert into public.tasks (owner_id, title, due_date, is_private)
select id, t.title, (now() at time zone zone)::date, t.title = 'Gift'
from people, lateral (values ('Report'), ('Essay'), ('Gift')) t (title) where name <> 'single';

create function pg_temp.id_of(p_name text) returns uuid language sql as $$ select id from people where name = p_name $$;
create function pg_temp.task(p_name text, p_title text) returns uuid language sql as $$
  select id from public.tasks where owner_id = pg_temp.id_of(p_name) and title = p_title
$$;
-- What a statement answers to somebody who is signed in.
create function pg_temp.as_user(p_name text, p_sql text) returns jsonb language plpgsql as $$
declare
  v_answer jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.id_of(p_name), 'role', 'authenticated')::text, true);
  set local role authenticated;
  execute p_sql into v_answer;
  reset role;
  return v_answer;
end $$;
create function pg_temp.does(p_name text, p_action text, p_type text default null, p_minutes int default null, p_task uuid default null)
returns jsonb language sql as $$
  select pg_temp.as_user(p_name, format('select public.change_shared_session(%L, %L, %L, %L)', p_action, p_type, p_minutes, p_task));
$$;
create function pg_temp.starts(p_name text, p_type text, p_minutes int, p_task uuid default null) returns jsonb language sql as $$
  select pg_temp.as_user(p_name, format('select public.start_timer_session(%L, %L, %L)', p_type, p_minutes, p_task));
$$;
-- Pause, resume, stop and complete, as from before.
create function pg_temp.taps(p_name text, p_action text) returns jsonb language sql as $$
  select pg_temp.as_user(p_name, format('select public.change_timer_session(%L, %L)',
    (select id from public.timer_sessions where owner_id = pg_temp.id_of(p_name) and status = 'running'), p_action));
$$;
create function pg_temp.sees(p_name text) returns jsonb language sql as $$
  select pg_temp.as_user(p_name, 'select public.shared_session()') -> 'session';
$$;
create function pg_temp.hears(p_name text) returns text language sql as $$
  select pg_temp.as_user(p_name, 'select public.shared_session()') #>> '{news,what}';
$$;
create function pg_temp.stamp_of(p_name text) returns text language sql as $$
  select pg_temp.as_user(p_name, 'select public.shared_session()') ->> 'stamp';
$$;
-- "joined 1", or nothing: the state for both, and the place in the cycle.
create function pg_temp.both_see() returns text language sql as $$
  select case when a ->> 'id' = b ->> 'id' and a ->> 'state' = b ->> 'state' and a -> 'is_host' <> b -> 'is_host'
    then concat_ws(' ', a ->> 'state', a ->> 'cycle_position') when a is null and b is null then null else 'not the same' end
  from (select nullif(pg_temp.sees('aiden'), 'null') as a, nullif(pg_temp.sees('linh'), 'null') as b) s;
$$;
-- "focus 25, 20 left", "focus 25, 20 left, paused", or nothing.
create function pg_temp.runs(p_name text) returns text language sql as $$
  select format('%s %s, %s left', session_type, duration_minutes, round(extract(epoch from ends_at - coalesce(paused_at, now())) / 60, 1)::float)
    || case when paused_at is not null then ', paused' else '' end
  from public.timer_sessions where owner_id = pg_temp.id_of(p_name) and status = 'running';
$$;
create function pg_temp.works_on(p_name text) returns text language sql as $$
  select t.title from public.timer_sessions s left join public.tasks t on t.id = s.task_id
  where s.owner_id = pg_temp.id_of(p_name) and s.status = 'running';
$$;
-- Minutes of focus that were saved with a task.
create function pg_temp.counted(p_name text, p_title text) returns int language sql as $$
  select focus_seconds / 60 from public.tasks where id = pg_temp.task(p_name, p_title);
$$;
-- As if this time had gone by.
create function pg_temp.pass(p_time interval) returns void language sql as $$
  update public.timer_sessions set started_at = started_at - p_time, ends_at = ends_at - p_time, paused_at = paused_at - p_time
  where status = 'running' and owner_id in (select id from people);
  update private.shared_sessions set expires_at = expires_at - p_time, news_at = news_at - p_time where host_id in (select id from people);
$$;
-- Nothing between the two, and nothing done today.
create function pg_temp.fresh() returns void language sql as $$
  delete from private.shared_sessions where host_id in (select id from people);
  delete from public.timer_sessions where owner_id in (select id from people);
  update public.tasks set focus_seconds = 0, status = 'todo', completed_at = null where owner_id in (select id from people);
$$;

-- An invitation ------------------------------------------------------------------
select pg_temp.does('single', 'ask', 'focus', 25);
select is(pg_temp.sees('single'), null, 'without a partner there is nobody to ask');
select pg_temp.does('aiden', 'ask', 'short_break', 5);
select is(pg_temp.both_see(), null, 'nobody is asked to a break');
select pg_temp.does('aiden', 'ask');
select is(pg_temp.both_see(), null, 'nor to a session of no length');
select throws_ok($$ select pg_temp.does('aiden', 'ask', 'custom', 181) $$, '23514', null, 'nor to one of more than 180 minutes (MSG19)');
reset role;
select is(pg_temp.does('aiden', 'ask', 'focus', 25, pg_temp.task('linh', 'Essay')) ->> 'status', 'not_found', 'a task of the partner is none of one''s own');

select is(pg_temp.does('aiden', 'ask', 'focus', 25, pg_temp.task('aiden', 'Report')) -> 'tell',
  jsonb_build_object('what', 'asked', 'partner_id', pg_temp.id_of('linh'), 'session_type', 'focus', 'duration_minutes', 25),
  'the partner is told of an invitation');
select is(pg_temp.both_see(), 'asking 1', 'both see it');
select is((pg_temp.sees('aiden') ->> 'is_host')::boolean, true, 'it is of the one who asked');
select is((pg_temp.sees('linh') ->> 'expires_at')::timestamptz, now() + interval '10 minutes', 'and stands for 10 minutes');
select is(pg_temp.sees('single'), null, 'nobody else sees it');
select is(concat(pg_temp.runs('aiden'), pg_temp.runs('linh')), '', 'nothing runs yet');
create temp table asked as select pg_temp.sees('linh') ->> 'id' as id;
select is(pg_temp.does('aiden', 'ask', null, null, pg_temp.task('aiden', 'Gift')) -> 'tell', 'null', 'another task is no second invitation');
select is(pg_temp.sees('linh') ->> 'id', (select id from asked), 'it stays the same one');

select pg_temp.does('linh', 'cancel');
select pg_temp.does('aiden', 'decline');
select is(pg_temp.both_see(), 'asking 1', 'only who asked takes it back, and only who was asked declines it');
select pg_temp.does('linh', 'decline');
select is(pg_temp.both_see(), null, 'declined');
select is(pg_temp.hears('aiden'), 'declined', 'who asked hears of it');
select is(pg_temp.hears('linh'), null, 'and nobody hears what they did themselves');
select pg_temp.does('aiden', 'ask', 'focus', 25);
select pg_temp.does('aiden', 'cancel');
select is(concat_ws(' ', pg_temp.both_see(), pg_temp.hears('linh')), 'cancelled', 'taken back');

select pg_temp.does('aiden', 'ask', 'focus', 25);
create temp table stamp as select pg_temp.stamp_of('linh') as before;
select pg_temp.pass('10 minutes');
select is(pg_temp.both_see(), null, 'after 10 minutes it has lapsed');
select is(pg_temp.hears('aiden') || ' ' || pg_temp.hears('linh'), 'missed expired', 'and both are told so');
select isnt(pg_temp.stamp_of('linh'), (select before from stamp), 'an app that only looks sees that something is new');
select pg_temp.does('linh', 'join');
select is(pg_temp.runs('linh'), null, 'nobody comes into one that has lapsed');

-- Both begin ------------------------------------------------------------------------
select pg_temp.does('aiden', 'ask', 'focus', 25, pg_temp.task('aiden', 'Report'));
select is(pg_temp.does('linh', 'join', null, null, pg_temp.task('linh', 'Gift')) #>> '{tell,what}', 'joined', 'the partner comes');
select is(pg_temp.both_see(), 'joined 1', 'both are in it');
select is(pg_temp.hears('aiden'), 'joined', 'who asked hears of it');
select is((select count(distinct (started_at, ends_at))::int from public.timer_sessions where status = 'running' and owner_id in (select id from people)), 1,
  'the two begin and end at the same moment');
select ok((select started_at - now() between interval '3 seconds' and interval '6 seconds' from public.timer_sessions
  where status = 'running' and owner_id = pg_temp.id_of('linh')), 'after a 3, 2, 1 that both devices can show');
select is(pg_temp.works_on('aiden') || ' ' || pg_temp.works_on('linh'), 'Report Gift', 'each with their own task');
select is(pg_temp.sees('linh') #>> '{task,title}', 'Report', 'one sees what the other works on');
select is(pg_temp.sees('aiden') -> 'task', 'null', 'but no name of a private task (BR-05)');
select is((pg_temp.sees('aiden') ->> 'is_private')::boolean, true, 'only that there is one');
update public.settings set share_timer = false where user_id = pg_temp.id_of('aiden');
select is(pg_temp.sees('linh') -> 'task', 'null', 'nor any name of somebody who does not share their timer');
update public.settings set share_timer = true where user_id = pg_temp.id_of('aiden');
select pg_temp.taps('aiden', 'pause');
select is((select count(paused_at)::int from public.timer_sessions where status = 'running' and owner_id in (select id from people)), 0, 'there is no pause during the 3, 2, 1');

-- A pause of one is one for both
select pg_temp.pass('10 minutes 4.5 seconds');
select pg_temp.taps('linh', 'pause');
select is(pg_temp.runs('aiden') || ' | ' || pg_temp.runs('linh'), 'focus 25, 15 left, paused | focus 25, 15 left, paused', 'one pauses both');
select is(pg_temp.hears('aiden'), 'paused', 'the other one hears of it');
select is(concat_ws(' ', pg_temp.sees('aiden') ->> 'paused_by_me', pg_temp.sees('linh') ->> 'paused_by_me'), 'false true', 'and sees who it was');
select pg_temp.pass('5 minutes');
select pg_temp.taps('aiden', 'resume');
select is(pg_temp.runs('aiden') || ' | ' || pg_temp.runs('linh'), 'focus 25, 15 left | focus 25, 15 left', 'either goes on for both');
select is(pg_temp.hears('linh'), 'resumed', 'and the other one hears of it');
select is(pg_temp.sees('linh') ->> 'paused_by_me', null, 'nobody pauses it now');

-- The end ------------------------------------------------------------------------------
select pg_temp.pass('15 minutes');
select pg_temp.taps('linh', 'complete');
select is(concat(pg_temp.runs('aiden'), pg_temp.runs('linh')), '', 'whoever saves it at the end saves it for both');
select is(pg_temp.counted('aiden', 'Report') || ' ' || pg_temp.counted('linh', 'Gift'), '25 25', 'the time of each goes to their own task (BR-26)');
select private.complete_timer_session(id) from public.timer_sessions where owner_id = pg_temp.id_of('aiden');
select is(pg_temp.counted('aiden', 'Report'), 25, 'once');
select is(pg_temp.both_see(), 'over 1', 'both are asked how to go on');
select is(pg_temp.sees('linh') ->> 'next_type' || ' ' || (pg_temp.sees('linh') ->> 'next_minutes'), 'short_break 7', 'with the minutes of the one who asked');
select is(pg_temp.does('linh', 'next') #>> '{tell,what}', 'next', 'one of them presses');
select is(pg_temp.runs('aiden') || ' | ' || pg_temp.runs('linh'), 'short_break 7, 7 left | short_break 7, 7 left', 'and both rest at once');
select is(concat_ws(' ', pg_temp.both_see(), pg_temp.hears('aiden')), 'joined 1 next', 'the other one hears of it');
select pg_temp.does('aiden', 'next');
select is(pg_temp.runs('aiden'), 'short_break 7, 7 left', 'a second press begins nothing anew');
select pg_temp.pass('7 minutes');
select pg_temp.taps('aiden', 'complete');
update public.tasks set status = 'done', completed_at = now() where id = pg_temp.task('aiden', 'Report');
select pg_temp.does('aiden', 'next');
select is(pg_temp.both_see(), 'joined 2', 'after the break comes the second session');
select is(pg_temp.runs('linh'), 'focus 30, 30.1 left', 'with the focus minutes of the one who asked, after a 3, 2, 1');
select is(concat_ws(' ', pg_temp.works_on('aiden'), pg_temp.works_on('linh')), 'Gift', 'each goes on with their task, if there is still something to do on it');

-- Leaving --------------------------------------------------------------------------------
select pg_temp.pass('10 minutes');
select pg_temp.does('linh', 'leave');
select is(concat_ws(' | ', pg_temp.runs('aiden'), pg_temp.runs('linh')), 'focus 30, 20.1 left', 'who leaves leaves alone, and the clock of the other one runs on');
select is(pg_temp.counted('linh', 'Gift'), 25, 'what was left is not counted');
select is(concat_ws(' ', pg_temp.both_see(), pg_temp.hears('aiden')), 'left', 'the other one hears of it');

select pg_temp.fresh();
select pg_temp.does('aiden', 'ask', 'focus', 25);
select pg_temp.does('linh', 'join');
select pg_temp.taps('aiden', 'stop');
select is(concat_ws(' | ', pg_temp.runs('aiden'), pg_temp.runs('linh'), pg_temp.hears('linh')), 'focus 25, 25.1 left | left', 'an app that knows only "Dừng" leaves with it');
select pg_temp.does('linh', 'ask');
select pg_temp.does('aiden', 'join');
select pg_temp.starts('aiden', 'custom', 10);
select is(concat_ws(' | ', pg_temp.both_see(), pg_temp.runs('aiden'), pg_temp.hears('linh')), 'custom 10, 10 left | left', 'and so does somebody who starts something alone');

select pg_temp.fresh();
select pg_temp.does('aiden', 'ask', 'focus', 25);
select pg_temp.does('linh', 'join');
select pg_temp.pass('26 minutes');
select pg_temp.taps('aiden', 'complete');
select pg_temp.does('linh', 'leave');
select is(concat_ws(' ', pg_temp.both_see(), pg_temp.hears('aiden')), '', 'at the end it needs no word');
select pg_temp.does('aiden', 'next');
select is(pg_temp.runs('linh'), null, 'nobody is taken along who does not go on');

-- One begins first --------------------------------------------------------------------------
select pg_temp.fresh();
select pg_temp.does('aiden', 'ask', 'focus', 25, pg_temp.task('aiden', 'Report'));
select pg_temp.does('linh', 'first');
select is(concat(pg_temp.runs('aiden'), pg_temp.runs('linh')), '', 'only who asked can begin first');
select pg_temp.does('aiden', 'first');
select is(concat_ws(' | ', pg_temp.both_see(), pg_temp.runs('aiden'), pg_temp.works_on('aiden')), 'asking 1 | focus 25, 25 left | Report', 'the invitation stands meanwhile');
select is((pg_temp.sees('linh') ->> 'ends_at')::timestamptz, now() + interval '25 minutes', 'who was asked sees when it ends');
update stamp set before = pg_temp.stamp_of('linh');
select is(pg_temp.stamp_of('linh'), (select before from stamp), 'there is nothing new as long as nothing changes');
select pg_temp.taps('aiden', 'pause');
select isnt(pg_temp.stamp_of('linh'), (select before from stamp), 'a pause before they come is something new');
select pg_temp.taps('aiden', 'resume');
select pg_temp.pass('5 minutes 30 seconds');
select pg_temp.starts('linh', 'focus', 50);
select is(pg_temp.both_see(), 'asking 1', 'also when the partner does something else');
select pg_temp.does('linh', 'join', null, null, pg_temp.task('linh', 'Essay'));
select is(pg_temp.runs('aiden') || ' | ' || pg_temp.runs('linh'), 'focus 25, 19.5 left | focus 19, 19.5 left', 'who comes later ends with the other one');
select is((pg_temp.sees('aiden') ->> 'duration_minutes') || ' ' || (pg_temp.sees('aiden') ->> 'shared_minutes'), '25 19', 'they have 19 of the 25 minutes together');
select is((pg_temp.as_user('aiden', 'select public.partner_timer_session()') ->> 'duration_minutes')::int, 25, 'the ring of both is that of the whole session');
select pg_temp.pass('19 minutes 30 seconds');
select pg_temp.taps('aiden', 'complete');
select is(pg_temp.counted('aiden', 'Report') || ' ' || pg_temp.counted('linh', 'Essay'), '25 19', 'and each has the time that they were in it');

select pg_temp.fresh();
select pg_temp.starts('aiden', 'custom', 50);
select pg_temp.pass('10 minutes');
select pg_temp.taps('aiden', 'pause');
select is(pg_temp.does('aiden', 'ask', 'focus', 25) #>> '{tell,duration_minutes}', '50', 'an invitation during a session is one to this session');
select pg_temp.does('linh', 'join');
select is(pg_temp.runs('linh'), 'custom 40, 40 left, paused', 'into a pause one comes as into a pause');
select is((pg_temp.sees('aiden') ->> 'paused_by_me')::boolean, true, 'of the one who paused');
select pg_temp.pass('3 minutes');
select pg_temp.taps('linh', 'resume');
select is(pg_temp.runs('aiden') || ' | ' || pg_temp.runs('linh'), 'custom 50, 40 left | custom 40, 40 left', 'and both go on');

select pg_temp.fresh();
select pg_temp.starts('aiden', 'focus', 25);
select pg_temp.does('aiden', 'ask');
select pg_temp.taps('aiden', 'stop');
select is(concat_ws(' ', pg_temp.both_see(), pg_temp.hears('linh')), 'cancelled', 'an invitation to a session goes when it is stopped');
select pg_temp.does('aiden', 'ask', 'focus', 25);
select pg_temp.starts('aiden', 'custom', 40);
select is((pg_temp.sees('linh') ->> 'session_type') || ' ' || (pg_temp.sees('linh') ->> 'duration_minutes'), 'custom 40', 'it goes along with what is begun instead');
select pg_temp.starts('aiden', 'short_break', 5);
select is(concat_ws(' ', pg_temp.both_see(), pg_temp.hears('linh')), 'cancelled', 'but not into a break');
select pg_temp.starts('aiden', 'focus', 8);
select pg_temp.does('aiden', 'ask');
select pg_temp.pass('8 minutes');
select pg_temp.taps('aiden', 'complete');
select is(concat_ws(' ', pg_temp.both_see(), pg_temp.hears('linh')), '', 'and is over with the session');

-- Without an invitation ----------------------------------------------------------------------
select pg_temp.fresh();
select pg_temp.starts('aiden', 'focus', 25);
update public.settings set share_timer = false where user_id = pg_temp.id_of('aiden');
select pg_temp.does('linh', 'join');
select is(concat_ws(' ', pg_temp.both_see(), pg_temp.runs('linh')), '', 'nobody comes into a session that the partner does not share');
update public.settings set share_timer = true where user_id = pg_temp.id_of('aiden');
select pg_temp.does('linh', 'join');
select is(concat_ws(' | ', pg_temp.both_see(), pg_temp.runs('linh'), pg_temp.sees('aiden') ->> 'is_host'), 'joined 1 | focus 25, 25 left | true', 'into one that is shared they do');
select pg_temp.fresh();
select pg_temp.starts('aiden', 'short_break', 5);
select pg_temp.does('linh', 'join');
select is(concat_ws(' ', pg_temp.both_see(), pg_temp.runs('linh')), '', 'there is no coming into a break');
select pg_temp.does('aiden', 'ask', 'focus', 25);
select is(pg_temp.both_see(), null, 'nor an invitation out of one');

select pg_temp.fresh();
select pg_temp.does('aiden', 'ask', 'focus', 25);
select pg_temp.does('linh', 'ask', 'custom', 60);
select is(concat_ws(' | ', pg_temp.both_see(), pg_temp.runs('linh')), 'joined 1 | focus 25, 25.1 left', 'two invitations at once are an answer');

-- The cycle -----------------------------------------------------------------------------------
select pg_temp.fresh();
insert into public.timer_sessions (owner_id, session_type, duration_minutes, started_at, ends_at, status, completed_at)
select pg_temp.id_of('aiden'), t.type::public.session_type, 25, at, at + interval '25 minutes', 'completed', at + interval '25 minutes'
from (values ('focus', '30 hours'), ('focus', '5 hours'), ('long_break', '4 hours'), ('focus', '3 hours'), ('custom', '2 hours'), ('focus', '1 hour')) t (type, ago),
  lateral (select now() - t.ago::interval as at) s;
select pg_temp.does('aiden', 'ask', 'focus', 25);
select pg_temp.does('linh', 'join');
select is(pg_temp.both_see(), 'joined 4', 'the place in the cycle is that of the one who asked, since their last long break of today (BR-25)');
select pg_temp.pass('26 minutes');
select pg_temp.taps('linh', 'complete');
select is(pg_temp.sees('linh') ->> 'next_type' || ' ' || (pg_temp.sees('linh') ->> 'next_minutes'), 'long_break 20', 'after the fourth comes a long break');
select pg_temp.pass('1 hour');
select is(pg_temp.both_see(), null, 'an hour later nobody is asked any more');

-- Apart -----------------------------------------------------------------------------------------
select pg_temp.fresh();
select pg_temp.does('aiden', 'ask', 'focus', 25);
select pg_temp.does('linh', 'join');
select pg_temp.as_user('linh', 'select to_jsonb(public.unpair_users())');
select is(concat_ws(' | ', pg_temp.sees('aiden') ->> 'state', pg_temp.sees('linh') ->> 'state', pg_temp.runs('aiden'), pg_temp.runs('linh')),
  'focus 25, 25.1 left | focus 25, 25.1 left', 'without the partner each goes on alone (BR-41)');

select throws_ok($$ select pg_temp.as_user('linh', 'select to_jsonb(s) from private.shared_sessions s') $$, '42501', null, 'nobody reads the table itself');
reset role;
set local role anon;
select throws_ok($$ select public.change_shared_session('ask', 'focus', 25) $$, '42501', null, 'nor does anybody who is not signed in');

select * from finish();
rollback;
