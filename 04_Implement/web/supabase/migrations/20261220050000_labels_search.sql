-- M4: label colours and diacritic-free search text (BR-06, BR-35, UC-11–UC-14).

-- Label colours are keys of the current palette (SC-14 mockup: 4 swatches), so a label follows the
-- user's palette (BR-38) instead of carrying a fixed hex value.
alter table public.labels drop constraint labels_color_check;
alter table public.labels add constraint labels_color_check check (color in ('accent', 'accent-2', 'ink', 'muted'));

-- BR-35: lower case, Vietnamese diacritics removed, đ becomes d. Same result as foldSearch() in
-- src/shared/search.ts, which folds the keyword the same way.
create or replace function private.fold(p text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select lower(translate(coalesce(p, ''),
    'ÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝàáâãèéêìíòóôõùúýĂăĨĩŨũƠơƯưẠạẢảẤấẦầẨẩẪẫẬậẮắẰằẲẳẴẵẶặẸẹẺẻẼẽẾếỀềỂểỄễỆệỈỉỊịỌọỎỏỐốỒồỔổỖỗỘộỚớỜờỞởỠỡỢợỤụỦủỨứỪừỬửỮữỰựỲỳỴỵỶỷỸỹđĐ',
    'aaaaeeeiioooouuyaaaaeeeiioooouuyaaiiuuoouuaaaaaaaaaaaaaaaaaaaaaaaaeeeeeeeeeeeeeeeeiiiioooooooooooooooooooooooouuuuuuuuuuuuuuyyyyyyyydd'));
$$;

-- Title, notes, label name and sub-tasks of one task, folded.
create or replace function private.task_search_text(p_title text, p_notes text, p_label uuid, p_task uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select private.fold(concat_ws(' ', p_title, p_notes,
    (select name from public.labels where id = p_label),
    (select string_agg(title, ' ' order by position) from public.subtasks where task_id = p_task)));
$$;

create or replace function private.tasks_search_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.search_text := private.task_search_text(new.title, new.notes, new.label_id, new.id);
  return new;
end;
$$;

create trigger tasks_search_text
before insert or update of title, notes, label_id on public.tasks
for each row execute function private.tasks_search_trigger();

create or replace function private.subtasks_search_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.tasks t
  set search_text = private.task_search_text(t.title, t.notes, t.label_id, t.id)
  where t.id in (
    select (case when tg_op = 'DELETE' then old.task_id else new.task_id end)
    union select (case when tg_op = 'UPDATE' then old.task_id end)
  );
  return null;
end;
$$;

create trigger subtasks_search_text
after insert or update of title, task_id or delete on public.subtasks
for each row execute function private.subtasks_search_trigger();

create or replace function private.labels_search_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.tasks t
  set search_text = private.task_search_text(t.title, t.notes, t.label_id, t.id)
  where t.label_id = new.id;
  return null;
end;
$$;

create trigger labels_search_text
after update of name on public.labels
for each row execute function private.labels_search_trigger();

-- Existing rows.
update public.tasks set search_text = private.task_search_text(title, notes, label_id, id);

-- No trigram index: one couple has a few thousand tasks at most, a sequential ILIKE is enough.

revoke all on function private.fold(text), private.task_search_text(text, text, uuid, uuid),
  private.tasks_search_trigger(), private.subtasks_search_trigger(), private.labels_search_trigger()
  from public, anon, authenticated;
