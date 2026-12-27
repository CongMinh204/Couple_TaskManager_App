-- BR-05: the partner never receives a private task, not even its existence. The rule of a private series told that there is
-- one. Now the partner gets a rule only together with a task of the series that they may see.
drop policy recurrences_select on public.recurrences;
create policy recurrences_select on public.recurrences for select to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (select 1 from public.tasks t where t.series_id = recurrences.id)
  );
