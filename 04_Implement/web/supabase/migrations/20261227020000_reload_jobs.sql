-- The scheduler of the hosted database went on with the old list of jobs after the reminders were added. It reads the list
-- again when the settings of the server are read again. This must be a migration of its own: the one before has to be over.
do $$
begin
  perform pg_reload_conf();
exception when insufficient_privilege then
  raise notice 'the scheduler was not told; restart the project if the job "dispatch" does not run';
end;
$$;
