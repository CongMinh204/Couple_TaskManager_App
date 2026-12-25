#!/usr/bin/env bash
# Tries a backup out: bash check.sh <file>
# Restores it into an empty Supabase on this machine, saves that one too, and compares the two files.
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
source "$(dirname "$0")/common.sh"

file=${1:?Which file?}
here=$(dirname "$0")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

mkdir "$work/cuppo" "$work/first" "$work/second"
(cd "$work/cuppo" && supabase init && supabase db start)
bash "$here/restore.sh" "$file"
bash "$here/backup.sh" "$work/again"

unlock <"$file" | tar -C "$work/first" -xz
unlock <"$work"/again/* | tar -C "$work/second" -xz

# The database gives the rows in another order: the lines are sorted, and the end of a line does not count.
lines() { sed -E '/^-- Dumped (from|by) /d; /^\\(un)?restrict /d; s/(,| ON CONFLICT DO NOTHING;)$//' "$1" | LC_ALL=C sort; }
for part in schema.sql data.sql; do
  if ! cmp -s <(lines "$work/first/$part") <(lines "$work/second/$part"); then
    echo "$part is not the same after it was restored." >&2
    exit 1
  fi
done
echo "The backup can be restored: all of it came back."
