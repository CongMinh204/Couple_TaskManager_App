#!/usr/bin/env bash
# Puts a backup back: bash restore.sh <file>
# Rows that are missing return, rows that are there stay as they are. It is all or nothing: after an error the database
# is as it was before. In an empty project the tables are made first.
source "$(dirname "$0")/common.sh"

file=${1:?Which file?}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
if ! unlock <"$file" | tar -C "$work" -xz; then
  echo "The file cannot be opened. Is this the passphrase it was saved with?" >&2
  exit 1
fi

if [[ $(sql -At -c "select to_regclass('public.users') is null") == t ]]; then
  echo "This project is empty. Making the tables."
  sql --single-transaction -f - <"$work/schema.sql" >/dev/null
fi

rows >"$work/before"
sql --single-transaction -f - <"$work/data.sql" >/dev/null
rows >"$work/after"
echo "Table, rows before, rows now:"
LC_ALL=C join "$work/before" "$work/after"
