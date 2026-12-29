-- Two more icons for a habit: reading and code.
alter table public.habits drop constraint habits_icon_check;
alter table public.habits add constraint habits_icon_check
  check (icon in ('droplet', 'book', 'moon', 'sparkle', 'flame', 'cup', 'sun', 'timer', 'history', 'habits', 'check', 'calendar', 'reading', 'code'));
