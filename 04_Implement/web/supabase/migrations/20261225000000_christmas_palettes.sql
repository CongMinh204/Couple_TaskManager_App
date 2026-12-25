-- Three palettes for Christmas, and whether it snows in them (BR-38).
--
-- Only adds: a palette that was chosen before stays saved, also while the app does not show it.

alter type public.color_palette add value 'snowy';
alter type public.color_palette add value 'knit';
alter type public.color_palette add value 'yule';

alter table public.settings add column snowfall boolean not null default true;

grant update (snowfall) on public.settings to authenticated;
