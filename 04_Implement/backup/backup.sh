#!/usr/bin/env bash
# Saves the data of Cúp pồ in one encrypted file: bash backup.sh <folder>
source "$(dirname "$0")/common.sh"

folder=${1:?Which folder?}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$folder"

# How the tables are made. Supabase keeps the text of every migration it has run, so the file needs no other source.
{
  echo "create schema if not exists supabase_migrations;"
  echo "create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);"
  sql -At <<'SQL'
select E'\n-- ' || version || ' ' || coalesce(name, '') || E'\n' || array_to_string(statements, E'\n;\n\n') || E'\n;'
from supabase_migrations.schema_migrations order by version;
SQL
} >"$work/schema.sql"

# What is in them, with the accounts of the people, but not where they are signed in. A row that is still there when
# this is run stays as it is. All rows of a table are one statement, because partners refer to each other. The tables of
# the phase 0 tests (spike_) are left out.
postgres pg_dump --data-only --column-inserts --rows-per-insert=100000 --on-conflict-do-nothing \
  --table='public.*' --exclude-table='public.spike_*' --table=auth.users --table=auth.identities \
  --table=supabase_migrations.schema_migrations >"$work/data.sql"

if ! grep -q '^INSERT INTO public.users ' "$work/data.sql"; then
  echo "Nobody is in this backup, so something is wrong with it." >&2
  exit 1
fi

file="$folder/cuppo-$(TZ=Asia/Ho_Chi_Minh date +%F).tar.gz.gpg"
tar -C "$work" -cz schema.sql data.sql | lock >"$file"
rows
echo "Saved $file, $(wc -c <"$file") bytes."
