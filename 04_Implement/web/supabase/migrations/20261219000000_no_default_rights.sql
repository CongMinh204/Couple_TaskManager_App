-- A new Supabase project can hand every new table to whoever calls the API, and leave the row rules as the only
-- guard. The real project does not, and the migrations after this one were written for that: they grant by name what
-- the app needs. This starts every project from the same point, before any table is made. On the real project it
-- changes nothing.
alter default privileges for role postgres in schema public
  revoke select, insert, update, delete on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;
