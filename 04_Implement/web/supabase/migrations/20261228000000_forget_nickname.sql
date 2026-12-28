-- A nickname was for one partner (UC-35, UC-41). unpair_users() already forgets it. When a person is taken out of the app
-- (BR-41), the other one only loses the partner, and the next partner would have been shown under the old nickname.
-- So it goes whenever the partner does, in whatever way that happens.

create or replace function private.forget_nickname()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.settings set partner_nickname = null where user_id = new.id and partner_nickname is not null;
  return null;
end;
$$;
revoke all on function private.forget_nickname() from public, anon, authenticated;

create trigger users_forget_nickname
  after update of partner_id on public.users
  for each row when (old.partner_id is not null and new.partner_id is distinct from old.partner_id)
  execute function private.forget_nickname();

-- Whoever has no partner now has no nickname for one either.
update public.settings s set partner_nickname = null
from public.users u
where u.id = s.user_id and u.partner_id is null and s.partner_nickname is not null;
