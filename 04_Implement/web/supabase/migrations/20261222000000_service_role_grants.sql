-- The server (scheduled job, pairing, push) talks to PostgREST with the secret key,
-- which maps to the service_role database role. Newer Supabase projects no longer
-- grant that role access to tables created by migrations, so grant it explicitly.
-- RLS still applies to anon/authenticated; service_role bypasses RLS by design.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Tables, sequences and functions created by later migrations get the same access.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
