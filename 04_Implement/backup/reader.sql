-- Makes the account of the nightly backup, which can read everything and change nothing, and shows its address.
-- Run it in the SQL editor of Supabase. Once more gives the account a new password, and the old address stops working.
create or replace function pg_temp.backup_reader() returns text language plpgsql as $$
declare
  secret text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not exists (select from pg_roles where rolname = 'backup_reader') then
    create role backup_reader;
  end if;
  -- Past the row level security: otherwise the backup would be refused. It can still only read.
  execute format('alter role backup_reader login bypassrls password %L', secret);
  grant pg_read_all_data to backup_reader;
  return format(
    'postgresql://backup_reader.qlnuasnivpkgypkbjfju:%s@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require',
    secret
  );
end $$;

select pg_temp.backup_reader() as "DATABASE_URL";
