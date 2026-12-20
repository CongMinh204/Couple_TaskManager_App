-- M1: users and settings (SDD 2.7.1, 2.7.2, 2.10; BR-01, BR-02, BR-08, BR-38).
-- Rows are created by ProfileService.bootstrapProfile() on the first sign-in,
-- with the browser's time zone (SDD 3.1.1). RLS is the final guard.

create type public.color_palette as enum ('olive', 'jungle', 'diner');

-- Time zone names must be known to Postgres (IANA).
create or replace function private.is_valid_time_zone(p_tz text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from pg_catalog.pg_timezone_names where name = p_tz);
$$;

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text not null check (char_length(display_name) between 1 and 100),
  avatar_url text,
  time_zone text not null,
  partner_id uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint users_not_own_partner check (partner_id is null or partner_id <> id)
);

create table public.settings (
  user_id uuid primary key references public.users (id) on delete cascade,
  palette public.color_palette not null default 'olive',
  week_start smallint not null default 1 check (week_start between 1 and 7),
  -- OI-02 (decided 20/12/2026): null = no reminder, else one of the listed minutes.
  default_lead_minutes integer default 15 check (default_lead_minutes in (0, 5, 15, 30, 60, 1440)),
  all_day_reminder_time time not null default '09:00',
  pomodoro_minutes smallint not null default 25 check (pomodoro_minutes between 1 and 180),
  short_break_minutes smallint not null default 5 check (short_break_minutes between 1 and 180),
  long_break_minutes smallint not null default 15 check (long_break_minutes between 1 and 180),
  auto_start_next boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Validate time zones and keep updated_at current.
create or replace function private.users_check_time_zone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not private.is_valid_time_zone(new.time_zone) then
    raise exception 'invalid time zone: %', new.time_zone using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger users_check_time_zone
  before insert or update of time_zone on public.users
  for each row execute function private.users_check_time_zone();

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger settings_touch_updated_at
  before update on public.settings
  for each row execute function private.touch_updated_at();

-- The signed-in user's partner. SECURITY DEFINER so that policies on users can
-- use it without recursing into the users policy.
create or replace function private.partner_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select partner_id from public.users where id = auth.uid();
$$;

grant usage on schema private to authenticated;
revoke all on function private.partner_id() from public, anon;
grant execute on function private.partner_id() to authenticated;
grant execute on function private.is_valid_time_zone(text) to authenticated;

-- Row level security ------------------------------------------------------

alter table public.users enable row level security;
alter table public.settings enable row level security;

create policy users_select_own_or_partner on public.users
  for select to authenticated
  using (id = (select auth.uid()) or id = (select private.partner_id()));

create policy users_insert_own on public.users
  for insert to authenticated
  with check (
    id = (select auth.uid())
    and email = (select auth.jwt() ->> 'email')
    and partner_id is null
  );

create policy users_update_own on public.users
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy settings_select_own on public.settings
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy settings_insert_own on public.settings
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy settings_update_own on public.settings
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Column grants: partner_id changes only through the pairing functions (M2),
-- email and id never change.
revoke all on public.users, public.settings from anon, authenticated;
grant select on public.users to authenticated;
grant insert (id, email, display_name, avatar_url, time_zone) on public.users to authenticated;
grant update (display_name, time_zone) on public.users to authenticated;
grant select, insert on public.settings to authenticated;
grant update (palette, week_start, default_lead_minutes, all_day_reminder_time,
              pomodoro_minutes, short_break_minutes, long_break_minutes, auto_start_next)
  on public.settings to authenticated;
