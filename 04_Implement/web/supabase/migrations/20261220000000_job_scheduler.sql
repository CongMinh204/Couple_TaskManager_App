-- Reminder Scheduler (SDD 1.1, BR-23): pg_cron calls POST /api/jobs/dispatch
-- every minute through pg_net. The URL and the secret live in Supabase Vault,
-- never in a migration:
--   select vault.create_secret('https://<app>.vercel.app/api/jobs/dispatch', 'dispatch_url');
--   select vault.create_secret('<same value as JOB_SECRET>', 'job_secret');
-- Until both secrets exist the job does nothing.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.call_dispatch()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'dispatch_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'job_secret';
  if v_url is null or v_secret is null then
    return;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_secret
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 25000
  );
end;
$$;

revoke all on function private.call_dispatch() from public, anon, authenticated;

-- Idempotent: re-running the migration replaces the schedule.
select cron.unschedule(jobid) from cron.job where jobname = 'dispatch-every-minute';
select cron.schedule('dispatch-every-minute', '* * * * *', 'select private.call_dispatch()');
