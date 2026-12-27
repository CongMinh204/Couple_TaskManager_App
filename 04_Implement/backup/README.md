# Backup of Cúp pồ

The free plan of Supabase keeps no backups. This saves the data every night in a **private** repository of its own,
because the one with the code is public.

- At 02:17 (Vietnam) GitHub reads the database with an account that can only read, and packs everything in one file:
  how the tables are made, all their rows, and the accounts people sign in with.
- The file is locked with a passphrase (AES-256) and kept for 90 days.
- Then it is tried out: restored into an empty Supabase, saved again, and the two are compared. The run is only green
  if everything came back.

Not in it: who is signed in at the moment, which reminders were sent today, the test tables of phase 0, and the settings
of Supabase, Vercel and Google (see "The project is gone").

## Set it up, once

1. **GitHub:** make a new repository named `cuppo-backup`, **Private**, without any files in it. Then send it this
   folder, from the root of the code:
   ```bash
   git subtree push --prefix=04_Implement/backup https://github.com/<you>/cuppo-backup.git main
   ```
   The same line sends it later changes of this folder.
2. **Supabase → SQL Editor:** paste [reader.sql](reader.sql) and press Run. It answers with an address that starts with
   `postgresql://backup_reader`. Nobody can look it up later; running it again makes a new one.
3. **GitHub, `cuppo-backup` → Settings → Secrets and variables → Actions → New repository secret**, twice:
   - `DATABASE_URL`: the address of step 2.
   - `BACKUP_PASSPHRASE`: 20 letters or more. Let your password manager make it **and keep it there**: without it no
     file can be opened, by anyone.
4. **`cuppo-backup` → Actions → backup → Run workflow.** After some minutes it is green.
5. **Your picture on GitHub → Settings → Notifications → Actions:** e-mail for failed workflows. A backup that stops
   must not stop in silence.

## Rows are missing

Something was deleted that should not have been. A restore brings back the rows that are missing and leaves the others
as they are, so it does not undo a change.

1. **Supabase → Connect → Session pooler:** copy the address and put the password of the database in it. If nobody
   knows it, or if it has signs like `@` `#` `/` in it, take a new one of letters and digits: Project Settings →
   Database → Reset database password. The app does not use it.
2. `cuppo-backup` → Settings → Secrets → `RESTORE_URL`: that address.
3. Actions → restore → Run workflow. It takes the last good backup. For another night, open its run under "backup" and
   type the number at the end of its address.
4. Delete the secret `RESTORE_URL`. It can change everything.

If a run stops with an error, nothing has been changed. "Violates foreign key constraint" means that something with the
same name has been made since, for instance a label: rename the new one and run it again.

## The project is gone

1. Make a new project on Supabase, in the region Singapore.
2. Restore into it as above, with its own address. The tables are made first.
3. Set up again what is not in the backup, as in `04_Implement/web/README.md`: Google sign-in, the two secrets for the
   job that sends the reminders, and on Vercel the three values of Supabase. Everyone signs in once more and finds their
   data.
4. Run `reader.sql` there, with the new project's name in its address, and change `DATABASE_URL`.

## Look into a file

Download it from its run and open it in Git Bash. It asks for the passphrase and leaves `schema.sql` and `data.sql`:

```bash
gpg --decrypt cuppo-2026-12-26.tar.gz.gpg | tar -xz
```

Both are in plain text. Do not leave them lying around.
