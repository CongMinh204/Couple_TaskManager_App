# Shared by the scripts beside it. All of them need DATABASE_URL and BACKUP_PASSPHRASE (README.md).
set -euo pipefail

: "${DATABASE_URL:?The address of the database is missing, see README.md}"
BACKUP_PASSPHRASE=${BACKUP_PASSPHRASE:-}
if ((${#BACKUP_PASSPHRASE} < 20)); then
  echo "BACKUP_PASSPHRASE needs 20 letters or more, see README.md" >&2
  exit 1
fi

# The programs of Postgres 17, as on Supabase. Those on the machines of GitHub are older and refuse a newer database.
postgres() {
  docker run --rm -i --network host -e DATABASE_URL -e PGTZ=UTC postgres:17 sh -c 'exec "$0" "$DATABASE_URL" "$@"' "$@"
}

sql() { postgres psql -X -q -v ON_ERROR_STOP=1 "$@"; }

# "tasks 47": how many rows each table has.
rows() {
  sql -At -F ' ' <<'SQL'
select format('select %L, count(*) from public.%I', relname, relname)
from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r' and relname !~ '^spike_'
order by relname \gexec
SQL
}

# The passphrase goes in through a pipe of its own, so it is in no list of running programs.
lock() { gpg --batch --quiet --pinentry-mode loopback --passphrase-fd 3 --cipher-algo AES256 --symmetric 3<<<"$BACKUP_PASSPHRASE"; }
unlock() { gpg --batch --quiet --pinentry-mode loopback --passphrase-fd 3 --decrypt 3<<<"$BACKUP_PASSPHRASE"; }
