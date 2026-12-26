-- pg_cron writes a row into cron.job_run_details at every run and never removes one: the job
-- of every minute alone makes 1,440 rows a day, about 85 MB a year of the 500 MB of the free
-- plan. One week is kept, enough to look into a problem.
select cron.unschedule(jobid) from cron.job where jobname = 'prune-job-history';
select cron.schedule(
  'prune-job-history',
  '20 3 * * *', -- 03:20 UTC, 10:20 in Vietnam
  $$delete from cron.job_run_details where coalesce(end_time, start_time) < now() - interval '7 days'$$
);
