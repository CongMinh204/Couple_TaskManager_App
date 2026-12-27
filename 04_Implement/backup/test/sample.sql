-- Made-up data for the test of the backup: two people who are partners, a row or more in every table, and texts that
-- are hard to save (quotes, line breaks, a line that looks like one of the backup itself).
insert into auth.users (id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'an@test.local', '{"provider": "google"}', '{"full_name": "An \"A\" Nguyễn"}', '2026-01-02 03:04:05.678901+00', now()),
  ('00000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'linh@test.local', '{"provider": "google"}', '{}', now(), now());
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at) values
  ('1000001', '00000000-0000-0000-0000-00000000000a', '{"sub": "1000001", "email": "an@test.local"}', 'google', now()),
  ('1000002', '00000000-0000-0000-0000-00000000000b', '{"sub": "1000002", "email": "linh@test.local"}', 'google', now());

insert into public.users (id, email, display_name, time_zone) values
  ('00000000-0000-0000-0000-00000000000a', 'an@test.local', 'An', 'Asia/Saigon'),
  ('00000000-0000-0000-0000-00000000000b', 'linh@test.local', 'Linh', 'Asia/Shanghai');
update public.users set partner_id = '00000000-0000-0000-0000-00000000000b' where display_name = 'An';
update public.users set partner_id = '00000000-0000-0000-0000-00000000000a' where display_name = 'Linh';
insert into public.settings (user_id, palette, skipped_songs, partner_nickname) values
  ('00000000-0000-0000-0000-00000000000a', 'yule', '{one,"two, three"}', 'Gấu 🐻'),
  ('00000000-0000-0000-0000-00000000000b', 'olive', '{}', null);
insert into public.avatars (user_id, mime_type, image) values
  ('00000000-0000-0000-0000-00000000000a', 'image/webp', '\x00ff0a0d5c27');
insert into public.pair_invites (code, inviter_id, expires_at, used_by, used_at) values
  ('ABC234', '00000000-0000-0000-0000-00000000000a', now(), '00000000-0000-0000-0000-00000000000b', now());
insert into public.pair_attempts (user_id) values ('00000000-0000-0000-0000-00000000000b');
insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values
  ('00000000-0000-0000-0000-00000000000b', 'https://push.test.local/send/a-b_c?x=1&y=%2F', 'BMade-up_key', 'made-up_secret');

insert into public.labels (id, owner_id, name, color) values
  ('00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0000-00000000000a', 'Học tập', 'accent');
insert into public.recurrences (id, owner_id, repeat_type, anchor_date) values
  ('00000000-0000-0000-0002-000000000001', '00000000-0000-0000-0000-00000000000a', 'weekly', '2026-12-01');
insert into public.tasks (id, owner_id, series_id, label_id, title, notes, due_date) values
  ('00000000-0000-0000-0003-000000000001', '00000000-0000-0000-0000-00000000000a', null, '00000000-0000-0000-0001-000000000001', 'Mua quà ''Noel''', E'Dòng 1,\n-- Dumped from nowhere\n\\. C:\\tạm\n\tthụt vào;', '2026-12-24'),
  ('00000000-0000-0000-0003-000000000002', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0002-000000000001', null, 'Dọn nhà', null, '2026-12-27');
insert into public.tasks (owner_id, title, due_date, is_all_day, start_at, end_at, status, completed_at, is_on_time, is_private) values
  ('00000000-0000-0000-0000-00000000000b', '$$ :tên "x" $1', '2026-12-25', false, '2026-12-25 02:00+00', '2026-12-25 03:00+00', 'done', now(), true, true);
insert into public.subtasks (task_id, title, position) values
  ('00000000-0000-0000-0003-000000000001', 'Giấy gói', 0),
  ('00000000-0000-0000-0003-000000000001', 'Thiệp', 1);
insert into public.timer_sessions (owner_id, task_id, session_type, duration_minutes, started_at, ends_at, status, completed_at) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0003-000000000001', 'focus', 25, '2026-12-24 01:00+00', '2026-12-24 01:25+00', 'completed', '2026-12-24 01:25+00');
insert into public.habits (id, owner_id, name, icon, color, weekdays, daily_target, unit, reminder_time, start_date) values
  ('00000000-0000-0000-0004-000000000001', '00000000-0000-0000-0000-00000000000b', 'Uống nước', 'droplet', 'accent', '{1,2,3,4,5}', 8, 'ly', '09:30', '2026-12-01');
insert into public.habit_logs (habit_id, owner_id, log_date, count) values
  ('00000000-0000-0000-0004-000000000001', '00000000-0000-0000-0000-00000000000b', '2026-12-24', 11);
