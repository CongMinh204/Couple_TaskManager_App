-- BR-06: ten colours instead of four, for labels and habits. The four old ones stay: nothing saved changes.
alter table public.labels drop constraint labels_color_check;
alter table public.labels add constraint labels_color_check
  check (color in ('accent', 'accent-2', 'ink', 'muted', 'orange', 'pink', 'purple', 'blue', 'green', 'brown'));
alter table public.habits drop constraint habits_color_check;
alter table public.habits add constraint habits_color_check
  check (color in ('accent', 'accent-2', 'ink', 'muted', 'orange', 'pink', 'purple', 'blue', 'green', 'brown'));
