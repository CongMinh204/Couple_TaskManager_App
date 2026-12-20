-- Labels and search text (M4, BR-06, BR-35, UC-11–UC-14). Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a4', 'label-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b4', 'label-b@test.local');
insert into public.users (id, email, display_name, time_zone, partner_id) values
  ('00000000-0000-0000-0000-0000000000a4', 'label-a@test.local', 'aiden', 'Asia/Saigon', null),
  ('00000000-0000-0000-0000-0000000000b4', 'label-b@test.local', 'Linh', 'Asia/Shanghai', null);
update public.users set partner_id = '00000000-0000-0000-0000-0000000000b4' where id = '00000000-0000-0000-0000-0000000000a4';
update public.users set partner_id = '00000000-0000-0000-0000-0000000000a4' where id = '00000000-0000-0000-0000-0000000000b4';

create function pg_temp.login(p_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;
create temp table t_ids (name text primary key, id uuid);
grant all on t_ids to authenticated;

select pg_temp.login('00000000-0000-0000-0000-0000000000a4');
insert into public.labels (name, color) values ('Sức khỏe', 'accent-2');
insert into t_ids select 'label', id from public.labels where name = 'Sức khỏe';
select is((select owner_id from public.labels where name = 'Sức khỏe'), '00000000-0000-0000-0000-0000000000a4'::uuid, 'a new label belongs to its creator (UC-12)');
select throws_ok($$ insert into public.labels (name, color) values ('Khác', '#ff0000') $$, '23514', null, 'colour must be a palette key');
select throws_ok($$ insert into public.labels (name, color) values ('  sức KHỎE ', 'ink') $$, '23505', null, 'names are unique per owner, ignoring case and spaces');
select throws_ok($$ insert into public.labels (name, color) values (repeat('x', 31), 'ink') $$, '23514', null, 'names have at most 30 characters');

insert into t_ids select 'task', (public.create_task(jsonb_build_object(
  'title', 'Đi chợ', 'notes', 'Mua RAU', 'due_date', '2027-01-01', 'label_id', (select id from t_ids where name = 'label'),
  'subtasks', jsonb_build_array(jsonb_build_object('title', 'Trứng gà')))) ->> 'id')::uuid;
select is((select search_text from public.tasks where id = (select id from t_ids where name = 'task')),
  'di cho mua rau suc khoe trung ga', 'search text folds title, notes, label and sub-tasks (BR-35)');

update public.labels set name = 'Ăn uống' where id = (select id from t_ids where name = 'label');
select ok((select search_text like '%an uong%' from public.tasks where id = (select id from t_ids where name = 'task')),
  'renaming a label refreshes the search text (UC-13)');

select public.update_task((select id from t_ids where name = 'task'), jsonb_build_object('subtasks', jsonb_build_array(jsonb_build_object('title', 'Cá thu'))));
select ok((select search_text like '%ca thu' and search_text not like '%trung ga%' from public.tasks where id = (select id from t_ids where name = 'task')),
  'replacing sub-tasks refreshes the search text');
select ok((select search_text like '%di cho%' from public.tasks where id = (select id from t_ids where name = 'task')), 'title still searchable');

-- The partner reads but cannot change the labels (BR-04, BR-06) ----------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000b4');
select is((select count(*)::int from public.labels where owner_id = '00000000-0000-0000-0000-0000000000a4'), 1, 'partner reads the owner''s labels');
update public.labels set name = 'Hack' where id = (select id from t_ids where name = 'label');
delete from public.labels where id = (select id from t_ids where name = 'label');
select pg_temp.login('00000000-0000-0000-0000-0000000000a4');
select is((select name from public.labels where id = (select id from t_ids where name = 'label')), 'Ăn uống', 'partner cannot rename or delete the label');
select pg_temp.login('00000000-0000-0000-0000-0000000000b4');
select throws_ok($$ insert into public.labels (owner_id, name, color) values ('00000000-0000-0000-0000-0000000000a4', 'x', 'ink') $$,
  '42501', null, 'labels cannot be created for someone else');
insert into public.labels (name, color) values ('Ăn uống', 'accent');
select is((select count(*)::int from public.labels where name = 'Ăn uống'), 2, 'each person has their own label set');

-- Deleting a label (UC-14, D4) -----------------------------------------------------
select pg_temp.login('00000000-0000-0000-0000-0000000000a4');
delete from public.labels where id = (select id from t_ids where name = 'label');
select ok((select label_id is null from public.tasks where id = (select id from t_ids where name = 'task')), 'its tasks lose the label');
select ok((select search_text not like '%an uong%' from public.tasks where id = (select id from t_ids where name = 'task')),
  'and the label name leaves the search text');

select * from finish();
rollback;
