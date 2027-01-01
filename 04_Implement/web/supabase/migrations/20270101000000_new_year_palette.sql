-- A palette for the New Year, and whether there are fireworks in it (BR-38).
--
-- Only adds: what was chosen before stays as it is.

alter type public.color_palette add value 'newyear';

alter table public.settings add column fireworks boolean not null default true;

grant update (fireworks) on public.settings to authenticated;
