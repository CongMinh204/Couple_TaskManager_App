-- M2: pairing with an invite code (SDD 2.7.12, 2.7.13, 2.10; BR-39 to BR-42).
-- All pairing writes go through SECURITY DEFINER functions, each one transaction.
-- Functions return a status instead of raising for expected refusals, so that
-- a wrong code can be recorded in pair_attempts (a raise would roll it back).
-- Status codes match the system messages: MSG24 wrong/used/expired/own code,
-- MSG25 already paired, MSG26 locked after 5 wrong codes in 15 minutes.

create table public.pair_invites (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  inviter_id uuid not null references public.users (id) on delete cascade,
  expires_at timestamptz not null,
  used_by uuid references public.users (id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- A code is unique among codes that have not been used.
create unique index pair_invites_code_unused_idx on public.pair_invites (code) where used_at is null;
create index pair_invites_inviter_idx on public.pair_invites (inviter_id);

create table public.pair_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index pair_attempts_user_time_idx on public.pair_attempts (user_id, created_at);

alter table public.pair_invites enable row level security;
alter table public.pair_attempts enable row level security;

-- Read own codes, and the code one used (to show when the pair started).
create policy pair_invites_select_own on public.pair_invites
  for select to authenticated
  using (inviter_id = (select auth.uid()) or used_by = (select auth.uid()));

create policy pair_attempts_select_own on public.pair_attempts
  for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.pair_invites, public.pair_attempts from anon, authenticated;
grant select on public.pair_invites, public.pair_attempts to authenticated;

-- Helpers ------------------------------------------------------------------

create or replace function private.normalize_code(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
$$;

create or replace function private.random_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  -- A-Z and 2-9 without 0, O, 1 and I: 32 symbols, so each byte maps evenly.
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea := extensions.gen_random_bytes(6);
  v_code text := '';
begin
  for i in 0..5 loop
    v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
  end loop;
  return v_code;
end;
$$;

-- True when the user has 5 or more wrong codes in the last 15 minutes (BR-39).
create or replace function private.pairing_locked(p_user uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select count(*) >= 5
  from public.pair_attempts
  where user_id = p_user and created_at > now() - interval '15 minutes';
$$;

create or replace function private.record_wrong_code(p_user uuid)
returns void
language sql
set search_path = ''
as $$
  delete from public.pair_attempts where user_id = p_user and created_at < now() - interval '1 day';
  insert into public.pair_attempts (user_id) values (p_user);
$$;

-- Public functions (called through rpc) ---------------------------------------

-- UC-39: closes the caller's older unused codes and creates a new one, valid 24 h.
create or replace function public.create_invite()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_code text;
  v_expires timestamptz := now() + interval '24 hours';
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  perform 1 from public.users where id = v_user and partner_id is null for update;
  if not found then
    return jsonb_build_object('status', 'MSG25');
  end if;

  update public.pair_invites set expires_at = least(expires_at, now())
  where inviter_id = v_user and used_at is null and expires_at > now();

  for attempt in 1..10 loop
    v_code := private.random_invite_code();
    begin
      insert into public.pair_invites (code, inviter_id, expires_at) values (v_code, v_user, v_expires);
      return jsonb_build_object('status', 'ok', 'code', v_code, 'expires_at', v_expires);
    exception when unique_violation then
      -- The same code is still unused somewhere; try another.
    end;
  end loop;
  raise exception 'could not create a unique invite code';
end;
$$;

-- UC-39 on opening SC-16: the active code, or a new one when there is none.
-- Idempotent, so two screens loading at once get the same code instead of one closing the other.
create or replace function public.ensure_invite()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_invite record;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  perform 1 from public.users where id = v_user and partner_id is null for update;
  if not found then
    return jsonb_build_object('status', 'MSG25');
  end if;
  select code, expires_at into v_invite from public.pair_invites
  where inviter_id = v_user and used_at is null and expires_at > now()
  order by created_at desc limit 1;
  if found then
    return jsonb_build_object('status', 'ok', 'code', v_invite.code, 'expires_at', v_invite.expires_at);
  end if;
  -- The row lock above is held, so create_invite cannot race with another caller here.
  return public.create_invite();
end;
$$;

-- UC-40 step 3: checks a code and returns the inviter, without pairing.
create or replace function public.preview_invite(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_invite public.pair_invites;
  v_inviter public.users;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if private.pairing_locked(v_user) then
    return jsonb_build_object('status', 'MSG26');
  end if;
  if exists (select 1 from public.users where id = v_user and partner_id is not null) then
    return jsonb_build_object('status', 'MSG25');
  end if;

  select * into v_invite from public.pair_invites
  where code = private.normalize_code(p_code) and used_at is null;

  if v_invite.id is null or v_invite.expires_at <= now() or v_invite.inviter_id = v_user then
    perform private.record_wrong_code(v_user);
    return jsonb_build_object('status', 'MSG24');
  end if;

  select * into v_inviter from public.users where id = v_invite.inviter_id;
  if v_inviter.partner_id is not null then
    return jsonb_build_object('status', 'MSG25');
  end if;

  return jsonb_build_object(
    'status', 'ok',
    'partner', jsonb_build_object(
      'id', v_inviter.id,
      'display_name', v_inviter.display_name,
      'avatar_url', v_inviter.avatar_url,
      'time_zone', v_inviter.time_zone
    )
  );
end;
$$;

-- UC-40 step 6: links both users and marks the code used, in one transaction (BR-40).
create or replace function public.pair_users(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_invite public.pair_invites;
  v_partner uuid;
  v_count int;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if private.pairing_locked(v_user) then
    return jsonb_build_object('status', 'MSG26');
  end if;

  select * into v_invite from public.pair_invites
  where code = private.normalize_code(p_code) and used_at is null
  for update;

  if v_invite.id is null or v_invite.expires_at <= now() or v_invite.inviter_id = v_user then
    perform private.record_wrong_code(v_user);
    return jsonb_build_object('status', 'MSG24');
  end if;
  v_partner := v_invite.inviter_id;

  -- Lock both users in a fixed order so that two crossing requests cannot deadlock.
  perform 1 from public.users where id in (v_user, v_partner) order by id for update;
  select count(*) into v_count from public.users
  where id in (v_user, v_partner) and partner_id is null;
  if v_count <> 2 then
    return jsonb_build_object('status', 'MSG25');
  end if;

  update public.users set partner_id = v_partner where id = v_user;
  update public.users set partner_id = v_user where id = v_partner;
  update public.pair_invites set used_by = v_user, used_at = now() where id = v_invite.id;
  -- Neither person can be invited by an older code any more.
  update public.pair_invites set expires_at = least(expires_at, now())
  where inviter_id in (v_user, v_partner) and used_at is null and expires_at > now();

  return jsonb_build_object('status', 'ok', 'partner_id', v_partner);
end;
$$;

-- UC-41: clears partner_id on both users in one transaction (BR-41).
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
  return jsonb_build_object('status', 'ok');
end;
$$;

revoke all on function public.create_invite(), public.ensure_invite(), public.preview_invite(text), public.pair_users(text),
  public.unpair_users() from public, anon;
grant execute on function public.create_invite(), public.ensure_invite(), public.preview_invite(text), public.pair_users(text),
  public.unpair_users() to authenticated;
revoke all on function private.normalize_code(text), private.random_invite_code(),
  private.pairing_locked(uuid), private.record_wrong_code(uuid) from public, anon, authenticated;
