-- Focus history by task, the partner's running session, music and bells, pictures and nicknames
-- (SDD 2.7.1, 2.7.2, 2.7.9; UC-21, UC-24, UC-25, UC-35, UC-36).
--
-- Only adds columns, a table and functions, so a version of the app that does not know them keeps working.

-- Settings -----------------------------------------------------------------

create type public.end_bell as enum ('single', 'two_notes', 'wind_chime', 'off');

alter table public.settings
  add column share_timer boolean not null default true,
  add column focus_music boolean not null default true,
  -- The songs the owner left out (ids of src/constants/songs.ts), so a song added later is played.
  add column skipped_songs text[] not null default '{}' check (cardinality(skipped_songs) <= 100),
  add column end_bell public.end_bell not null default 'two_notes',
  -- The owner's name for the partner. Not in users, because the partner reads that row.
  add column partner_nickname text check (char_length(btrim(partner_nickname)) between 1 and 20);

grant update (share_timer, focus_music, skipped_songs, end_bell, partner_nickname) on public.settings to authenticated;

-- UC-41. Also forgets the nicknames: they were for this partner.
create or replace function public.unpair_users()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_partner uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select partner_id into v_partner from public.users where id = v_user for update;
  if v_partner is null then
    return jsonb_build_object('status', 'ok');
  end if;
  perform 1 from public.users where id in (v_user, v_partner) order by id for update;
  update public.users set partner_id = null where id in (v_user, v_partner);
  update public.settings set partner_nickname = null where user_id in (v_user, v_partner);
  return jsonb_build_object('status', 'ok');
end;
$$;

-- Profile pictures ----------------------------------------------------------

-- A small square the app has already cropped, so it lives beside the profile instead of in a file store.
create table public.avatars (
  user_id uuid primary key default auth.uid() references public.users (id) on delete cascade,
  mime_type text not null check (mime_type in ('image/webp', 'image/jpeg')),
  image bytea not null check (octet_length(image) between 1 and 300000),
  -- Part of the picture's address: a new picture is a new address.
  updated_at timestamptz not null default now()
);

create trigger avatars_touch_updated_at
  before update on public.avatars
  for each row execute function private.touch_updated_at();

alter table public.avatars enable row level security;

create policy avatars_select on public.avatars for select to authenticated
  using (user_id = (select auth.uid()) or user_id = (select private.partner_id()));
create policy avatars_insert_own on public.avatars for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy avatars_update_own on public.avatars for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.avatars to authenticated;
grant insert (mime_type, image), update (mime_type, image) on public.avatars to authenticated;

-- Timer ---------------------------------------------------------------------

-- The partner's focus session that runs or is paused, or null. A partner who does not share it looks the
-- same as one without a session. Of a private task only the fact is told (BR-05).
create or replace function public.partner_timer_session()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id,
    'session_type', s.session_type,
    'duration_minutes', s.duration_minutes,
    'started_at', s.started_at,
    'ends_at', s.ends_at,
    'paused_at', s.paused_at,
    'is_private', coalesce(t.is_private, false),
    'task', case when t.id is not null and not t.is_private
      then jsonb_build_object('id', t.id, 'title', t.title, 'priority', t.priority) end)
  from public.users me
  join public.settings p on p.user_id = me.partner_id and p.share_timer
  join public.timer_sessions s on s.owner_id = me.partner_id and s.status = 'running'
  left join public.tasks t on t.id = s.task_id
  where me.id = auth.uid()
    and s.session_type in ('focus', 'custom')
    and (s.paused_at is not null or s.ends_at > now());
$$;

-- UC-25: gives a saved session another task, or none; its time goes along (BR-26).
create or replace function public.move_timer_session(p_id uuid, p_task_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.timer_sessions;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into s from public.timer_sessions
  where id = p_id and owner_id = auth.uid() and status = 'completed' for update;
  if not found
    or (p_task_id is not null and not exists (select 1 from public.tasks where id = p_task_id and owner_id = auth.uid())) then
    return jsonb_build_object('status', 'not_found');
  end if;
  if s.task_id is distinct from p_task_id then
    update public.timer_sessions set task_id = p_task_id where id = p_id;
    update public.tasks set focus_seconds = greatest(0, focus_seconds - private.focus_seconds(s)) where id = s.task_id;
    update public.tasks set focus_seconds = focus_seconds + private.focus_seconds(s) where id = p_task_id;
  end if;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- Tasks -----------------------------------------------------------------------

-- UC-36. The focus sessions stay in the history without their task; a series goes on with its open task.
create or replace function public.delete_completed_tasks()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from public.tasks where owner_id = auth.uid() and status = 'done';
  get diagnostics v_count = row_count;
  delete from public.recurrences r
  where r.owner_id = auth.uid() and not exists (select 1 from public.tasks where series_id = r.id);
  return jsonb_build_object('status', 'ok', 'count', v_count);
end;
$$;

revoke all on function public.partner_timer_session(), public.move_timer_session(uuid, uuid),
  public.delete_completed_tasks() from public, anon;
grant execute on function public.partner_timer_session(), public.move_timer_session(uuid, uuid),
  public.delete_completed_tasks() to authenticated;
