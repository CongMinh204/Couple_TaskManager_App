#!/usr/bin/env bash
# The whole way with made-up data: saves it as the account of the nightly backup, restores it into an empty Supabase,
# and brings back rows that were deleted. GitHub runs it after every change (.github/workflows/backup-ci.yml).
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
export BACKUP_PASSPHRASE="made up, for this test only"
cd "$(dirname "$0")/.."
source common.sh

(cd ../web && supabase db start)
sql <test/sample.sql
password=$(sql -At <reader.sql | grep -oE '[0-9a-f]{64}')
reader="postgresql://backup_reader:$password@127.0.0.1:54322/postgres"

if DATABASE_URL=$reader sql -c "delete from public.tasks" 2>/dev/null; then
  echo "The account of the backup can delete." >&2
  exit 1
fi
rm -rf saved
DATABASE_URL=$reader bash backup.sh saved
if grep -q "Uống nước" saved/*; then
  echo "The backup can be read without the passphrase." >&2
  exit 1
fi
(cd ../web && supabase stop --no-backup)

bash check.sh saved/*
all=$(rows)
if grep -q ' 0$' <<<"$all"; then
  echo "A table without made-up data, see test/sample.sql: $all" >&2
  exit 1
fi

# In use: some rows are gone, one has changed. Only what is missing returns.
sql -c "delete from public.tasks where notes is not null; delete from public.habits; update public.users set display_name = 'An mới' where display_name = 'An'"
bash restore.sh saved/*
if [[ $(rows) != "$all" || $(sql -At -c "select count(*) from public.users where display_name = 'An mới'") != 1 ]]; then
  echo "The deleted rows did not all return, or one that was there has changed." >&2
  exit 1
fi
echo "The way there and back works."
