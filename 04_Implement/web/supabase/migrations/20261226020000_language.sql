-- The language of the app, which everyone chooses for themselves: Vietnamese, English or German.
--
-- Who has an account already keeps Vietnamese. For a new account the app saves the language of the visitor.

alter table public.settings add column language text not null default 'vi'
  constraint settings_language_check check (language in ('vi', 'en', 'de'));

grant update (language) on public.settings to authenticated;
