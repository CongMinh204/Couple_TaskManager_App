# Couple Management App, the web app

Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind 4, Supabase (Postgres, Auth, RLS, pg_cron), Vercel.
Design: SRS v1.6, SDD v1.3, mockup "Couple Management App mockup". Plan: phase 0 (spikes) → phase 1 (M1–M6).

## Run locally

Needs Node 22+ and Docker.

```bash
npm install
npm run db:start                # Supabase local (Postgres, Auth, REST), applies supabase/migrations
cp .env.example .env.local      # fill in the values (see below)
npm run dev
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Environment values

| Name | Where it comes from |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | `npx supabase status` locally; Project Settings → API in Supabase |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` (once; keep the same pair forever, or every device must subscribe again) |
| `VAPID_SUBJECT` | `mailto:` address of the developer |
| `JOB_SECRET` | `openssl rand -hex 32`; the same value goes into Supabase Vault as `job_secret` |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | The Sentry integration sets them on Vercel (see "Error reports"). Empty locally: then nothing is reported |

Never commit `.env.local`; on Vercel set them in Project Settings → Environment Variables.

## Two databases

**Not all there yet: the previews of Vercel work on the real one until their values are set (the end of step 3
below).** Take this line out afterwards.

| Supabase project | Who works on it |
|---|---|
| `cuppo` (`qlnuasnivpkgypkbjfju`), the real one | Only the official site: the values for **Production** on Vercel |
| `cuppo-dev` (`kigjiacreahzgxmgtuyv`), for trying things | `npm run dev` on a computer (`.env.local`), and the previews of Vercel: every branch but `main` |

The Supabase CLI is then linked to `cuppo-dev`, so a command that names no project cannot reach anybody's data. A change
of the tables goes there first, then to the real one, right after a backup:

```bash
cat supabase/.temp/project-ref                        # look first: which project is linked
npx supabase db push --remote                         # cuppo-dev
npx supabase db push --remote=qlnuasnivpkgypkbjfju    # the real one, before the code that needs it goes to main
```

The first migration (20261219000000) takes away what a new project hands out by itself, so that every project comes out
like the real one.

Set `cuppo-dev` up, once:

1. Supabase → New project: `cuppo-dev`, Singapore, free plan. Then `npx supabase link <ref>` and
   `npx supabase db push --remote`. Its job for the reminders does nothing, because the two secrets for it are missing
   there; on a computer `npm run reminders` takes its place.
   After a week without use a free project is paused: wake it up in the dashboard.
2. Google sign-in as below, with the same OAuth client: one more redirect URI there, and at `cuppo-dev` the Site URL
   `http://localhost:3000` and the redirect URLs `http://localhost:3000/auth/callback` and
   `https://*-<your Vercel account>.vercel.app/auth/callback`.
3. `node scripts/use-database.mjs <ref of cuppo-dev>` puts its URL and its two keys into `.env.local` and keeps the file
   from before beside it. On Vercel put them by hand into the values for **Preview** and **Development**; the old ones
   stay for **Production** only.
4. Sign in on localhost with both accounts, then `npm run sample -- add <email> a`, and `b` for the partner.

To take the sample out of the real database, run the script with the file that was kept:
`node --env-file=.env.qlnuasnivpkgypkbjfju.local scripts/sample-data.mjs remove <email>`.

## Structure (SDD tables 12–13)

```
src/app/                 pages, layouts, API route handlers (Controllers)
src/app/sw.ts            service worker (Serwist): the pages without a connection + push + notification click
src/app/serwist/[path]   builds and serves /serwist/sw.js at build time
src/server/              persistence, push, jobs (server-only)
src/shared/config        typed environment values
src/constants            colour palettes, songs
src/i18n                 every text of the app, in Vietnamese, English and German
src/lib                  client-safe helpers
public/music             songs for focus sessions, with their sources and licences in credits.txt
supabase/migrations      SQL migrations (tables, RLS, pg_cron)
```

`cacheComponents` is off on purpose: with it on, the Serwist route is not prerendered and would bundle
the service worker at request time on Vercel.

## Google sign-in (needed from M1)

1. Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID (Web application).
   Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Supabase → Authentication → Sign In / Providers → Google: paste the client ID and secret, enable.
3. Supabase → Authentication → URL Configuration: Site URL `https://<your-app>.vercel.app`,
   redirect URLs `https://<your-app>.vercel.app/auth/callback` (and `http://localhost:3000/auth/callback` for dev).

## Error reports (Sentry, free plan)

1. Vercel → Marketplace → Sentry → Install: plan Developer (free), connected to this project. It makes the account at
   Sentry and sets the four values above. Then deploy once more.
2. Sentry → Settings → Security & Privacy: turn on "Prevent Storing of IP Addresses".
3. Sentry → Monitors: a new uptime monitor for `https://<your-app>.vercel.app/api/health`, every 5 minutes. It sends an
   e-mail when the website or its database is not there.

What is reported, and what never leaves the app, is under E1 and E2 below.

## Visits (Google Analytics)

With `NEXT_PUBLIC_GA_ID` set, the official site counts which screens are opened (`src/components/analytics.tsx`): no
names, no contents, no ids of tasks or habits, no words searched for. In the web stream of the property, turn off
"Page changes based on browser history events" (Enhanced measurement), or Google reads the full addresses by itself.

## Backup

The free plan of Supabase keeps none. [`04_Implement/backup`](../backup/README.md) saves the data every night in a
private repository, and says how to bring it back.

## Putting it online

Production needs one Supabase project and one Vercel project (both free).

1. Supabase: create the project, then `npx supabase link <ref>` and `npx supabase db push --remote`.
2. Vercel: import the repository, set **Root Directory** to `04_Implement/web`, add the environment values, deploy.
3. Supabase SQL editor (turns on the job that sends the reminders):
   ```sql
   select vault.create_secret('https://<your-app>.vercel.app/api/jobs/dispatch', 'dispatch_url');
   select vault.create_secret('<JOB_SECRET>', 'job_secret');
   ```

A migration that adds or changes a job of `pg_cron` needs another one after it that calls `pg_reload_conf()`, as
`20261227020000_reload_jobs.sql` does. Without it the hosted scheduler goes on with the old list of jobs.

The test pages of phase 0 are gone; their tables (`spike_*`) are still in the database.

## Back to the version before

For an update that breaks the official site. Tried on 28/12/2026 while the site was asked every second: the older version
was there after 8 seconds, the newer one again as fast, and none of the 476 requests failed.

1. Vercel → the project → Overview → the tile Production Deployment → **Instant Rollback** → Continue → **Confirm
   Rollback**. The free plan only offers the version right before.
2. From then on a push to `main` is built, but does not go online. Repair the code, push it, and when that version is
   ready: the same tile → **Manage** → choose it → **Confirm**. After that, pushes go online by themselves again.

The database stays as it is. A migration only adds, so the version before still works with it.

## Taking a person out

The app has no button for it. `supabase/tests/delete_account.test.sql` does the same with made-up people.

1. Supabase, project `cuppo` → Authentication → Users → the person → **Delete user**. Everything of theirs goes at once.
   The partner keeps what is the partner's, is alone then, and can pair with somebody else.
2. On the devices of the person the app goes to the introduction as soon as it asks the server for something, and deletes
   what it had kept. With the same Google account they can come back, and start with nothing.
3. The nightly backups still have the data of the person for 90 days.

Was it the wrong one? "Rows are missing" in the [README of the backup](../backup/README.md) brings back what was there the
night before. But the partner does not know of them any more, while they would still see what the partner shares. So run
this in the SQL editor right after it; then the two pair with a new code:

```sql
update public.users u set partner_id = null
where partner_id is not null
  and not exists (select 1 from public.users p where p.id = u.partner_id and p.partner_id = u.id);
```

## Rules decided while building (since 20/12/2026)

They filled gaps in SRS 1.5 and SDD 1.2 and are part of SRS 1.6 and SDD 1.3 now. Where a rule says that it changes the
SDD or is not in it, version 1.2 is meant. Here each one stands with its place in the code.

| # | Rule | Where in code |
|---|------|---------------|
| R1 | Deleting a not-done recurring occurrence with "Chỉ lần này" skips it: the next occurrence is created, so the series goes on. "Cả chuỗi" deletes every not-done occurrence; done ones are kept for the statistics. | `delete_task()` |
| R2 | Unticking a done occurrence keeps the occurrence already created after it; ticking it again does not create a second one. | `spawn_next()` |
| R3 | Saving an edit of a recurring task asks "Chỉ lần này / Cả chuỗi". "Cả chuỗi" applies every change except the date and the sub-tasks to the other not-done occurrences. | `update_task()`, SC-05 |
| R4 | The next occurrence is the first day of the rule after the owner's today (changes SDD 5.2.1: "due date + 1"). A daily task due 15/12 and completed 20/12 continues on 21/12. Skipped days do not count towards "Sau N lần". | `spawn_next()` |
| D1–D7 | Partner switch, lead-time choices 0/5/15/30/60/1440 min (default 15), default priority Vừa, length limits (title 200, notes 2000, sub-task 200, label 30, habit 60, unit 20), deleting a label leaves its tasks unlabelled, partner search filtered by RLS, desktop delete by hover button and Delete key. | see plan |

### Added 23/12/2026

C1, C2, H3, H4 and H10 to H13 are approved by the project owner: the mockup shows them. The others were chosen while
coding and wait for a confirmation.

| # | Rule | Where in code |
|---|------|---------------|
| C1 | The week in the calendar is a time grid of 7 days. Phones also have "3 ngày", which the tab opens with; computers show a small month in the sidebar. | `components/calendar/` |
| C2 | The partner's side is named after the partner, "Của Linh", instead of "Của người ấy". | `ViewSwitch` |
| C3 | A new task starts with a time (next full hour, one hour long) instead of "Cả ngày", as on the boards. | `task-form.tsx` |
| C4 | Phones show the tab bar on the five tabs only. The screens under them go back with their own button, as on the boards. | `app-shell.tsx` |
| C5 | Windows from 1360 px fill their width (the boards are 1280 px wide). The month shows the names of the tasks under the header of the week view, the timer is a card as high as those of today beside it (T16), and "Hôm nay" has two columns (V2). | `wide-month.tsx`, `timer-card.tsx`, `task-list-screen.tsx` |
| C6 | Dates, times and lists are picked in cards of the app: those of the browser do not follow the palette. A closed field looks as on the boards. Scrollbars, the selection and the focus ring follow the palette too. The ring is for those who move with the keys: after a tap or a click there is none, in Safari either. | `components/ui/popover.tsx`, `globals.css`, `lib/focus-frame.ts` |
| T1 | A session can be paused and resumed ("Tạm dừng" is on the board, not in SDD 2.7.9 and 4.2.11): column `paused_at`, actions `pause` and `resume`. | migration `20261223000000` |
| T2 | A custom session is focus time: it counts in "Phiên x/4", in the totals and for its task. | `isFocus()` |
| T3 | "Phiên x/4" counts the focus sessions completed today since the last long break. | `focusDone()` |
| T4 | A stopped session is not in the history (OI-08). The stopwatch stays on the device and is not saved (OI-09). | `TimerService`, `use-stopwatch.ts` |
| T5 | The partner sees a focus session while it runs or is paused, unless "Chia sẻ phiên đang chạy" is off (OI-07). Not breaks, and not the stopwatch. Of a private task they only see "Việc riêng tư", in the history too (OI-06). | `partner_timer_session()` |
| T6 | The history shows where the time went instead of a list of sessions with tiles (OI-10): a bar for each task, the one with the most time first, then "Việc riêng tư" and "Không gắn việc". The occurrences of a repeating task share a bar. Breaks are left out. | `lib/focus-history.ts`, `focus-bars.tsx` |
| T7 | Deleting a session has the Undo bar and takes its time off the task. | `change_timer_session()` |
| T8 | "Tự chạy phiên kế tiếp" starts the next session if the app is open when one ends; found later, the dialog asks. An end more than an hour old is not announced. | `session-end.tsx` |
| T9 | `GET /api/timer/active` returns the running session, the sessions of the last 36 hours and the server's clock. `GET /api/timer/sessions` returns one day, week or month without `tiles`, and the closest days around it that have a session. | `server/dtos/timer.ts` |
| H1 | Streaks are worked out when a habit is read, not stored (SDD 2.7.10): a stored one would still show after a missed day. | `lib/habits.ts`, view `habit_history` |
| H2 | "Hoàn thành" is the share of the due days since the start date that were done, rounded down. Today counts once it is done (OI-12). The days in the archive count as missed. | `completionRate()` |
| H3 | The list has every active habit, those due today first; the others say "Hôm nay nghỉ" or "Bắt đầu 20/12". "x/y xong hôm nay" counts only the ones due today and is left out when there are none. | `habit-list-screen.tsx`, `habit-card.tsx` |
| H4 | The button of a card adds one check until the target is reached. Then it is a ✓, which takes the last check back (with a target of 1, the day). It does not in the first 600 ms: a quick tap too many changes nothing. | `habit-today.tsx` |
| H5 | In the details a tap on a past day gives it all the checks it misses (UC-30: one check), and a tap on a done day clears it. | `habit-month.tsx` |
| H6 | A habit can start on a later day. It takes no checks before that day, and none while it is archived. | `check_in_habit()` |
| H7 | The days of a habit are those of its owner (BR-28), also for the partner. The 4 weeks of the chart start on the first weekday of the person looking. | `HabitService.getDetail()` |
| H8 | A habit reminds at its time on its weekdays, unless the day is complete or the habit archived (P1). | `habits.reminder_time` |
| H9 | `GET /api/habits` returns the owner's today with the active and the archived habits, without the `date` and `archived` parameters of SDD 4.3.25. A habit comes with its done days of the last 37 days (`recentDays`), not in the export, which has them all. | `server/dtos/habit.ts` |
| H10 | The details have a row for today with − and + (one ✓ with a target of 1). Only there can more checks than the target be added (BR-27: 10/8). | `habit-today.tsx` |
| H11 | Edit, archive or restore, and delete are a ⋯ menu on phones and three buttons on computers. Archiving stays on the screen, which then takes no checks; deleting asks first (MSG13) and goes back to the list. | `habit-actions.tsx`, `delete-habit.tsx` |
| H12 | In the calendar of a habit, done days one after the other are one piece, in the full colour for the streak that goes on and a pale one for those before it. The weekdays it is not meant for have no background. | `habit-month.tsx` |
| H13 | On the partner's habits the note is "Chỉ xem · ngày tính theo múi giờ của Linh": days are not moved to another zone (H7). | `view-switch.tsx` |

### Added 24/12/2026

Approved by the project owner: the mockup shows them, and a clickable sample shows the motion of H16. T5, T6, T9, H4,
H9, H10 and H12 were changed on the same day; K1, K3, K5, K6 and K8 on 25/12/2026, when K10 and K11 were added.
K2, K4, K8 and K9, the 600 ms of H4 and where a habit in K7 leads were chosen while coding and wait for a confirmation.

| # | Rule | Where in code |
|---|------|---------------|
| T10 | The history opens with the latest day, week or month that has a session, and its arrows skip the empty ones. It shows 8 tasks at first. A row opens its sessions; in a month with more than 8 of them only the latest day is unfolded. | `use-shown-history.ts`, `focus-task.tsx` |
| T11 | A saved session can be given another task, or none. Its time goes along. | `move_timer_session()` |
| T12 | Music plays while a focus session runs, in the tab where it was started, in random order. It comes up at the start and goes down before the end; an iPhone does not let a page set the volume, so there it just begins and stops. After a reload the browser waits for a tap. | `lib/focus-music.ts` |
| T13 | A soft bell rings once at the end of a focus session and of a break, "Hai nốt" unless another one or none is chosen. With the app closed or the phone locked a notification comes instead (P1). | `lib/end-sound.ts` |
| T14 | The details of a task are a popup over the screen it was opened from. Phones have it for the running session only and open the page from their lists; computers have it everywhere but beside the list of today, which has its pane. The task is in the address (`#task/<id>`): Back closes the popup, a reload keeps it. "Sửa" shows the form in its place and returns to it. | `task-popup.tsx`, `task-link.tsx`, `use-task-place.ts` |
| T15 | Nothing can be started while a session runs or is paused. Its own task shows the time left where "Bắt đầu" was, as a link to the timer; the other tasks have no such button, and no clock in the lists. Nor has a done task. | `task-timer.tsx`, `useTaskTimer()` |
| T16 | Beside the timer, computers show the sessions of today, breaks included, and under them where their time went, as in the history (T6). A day without sessions has one card. | `today-panel.tsx` |
| S1 | Settings is a window over any screen, opened from the menu behind the user's picture, with popups for what needs more than a switch. Its place is in the address (`#settings/timer/bell`), so Back closes it. Pairing, labels and the export are parts of it; `/settings` and `/pairing` lead there. | `components/settings/`, `lib/address.ts` |
| S2 | People upload their own picture; without one their first letter shows, not the photo from Google. The browser crops it to 384 px, and the partner sees it too. | table `avatars`, `photo-popup.tsx` |
| S3 | A nickname replaces the partner's name in the whole app, only for the one who gave it. Unpairing forgets it. | `settings.partner_nickname` |
| S4 | Deleting the completed tasks keeps their focus sessions, which are then without a task. | `delete_completed_tasks()` |
| S5 | The export is made in the browser: one JSON file, or a zip with a CSV for each table. | `lib/export.ts` |
| H14 | The streak is the largest thing on a habit's card: a flame with the number, and a chain of the last days, as many as there is room for (7 with their weekdays, up to 30 with dates). A band is a run, a thin line the days off within it, a dot a missed day, a dashed ring today while it is open. | `day-chain.tsx`, `chainDays()` |
| H15 | The ring around the icon has a part for each check up to a target of 12, else a line that grows. It closes when the day is done, also after more checks than needed. Dots stand for a day off, and for a habit that has not started. | `habit-ring.tsx` |
| H16 | The habits move, in the list, in their details and in the streaks of the statistics. The flame always burns, gently on the first day and stronger with every day up to 30. A check closes the ring, slides the band to today, rolls the number and lets the flame flare up; the last one of the day rains paper. Cards come in one after the other, and what is further down once it is seen. A check is saved at once, whatever still moves. At rest a screen is that of its board, and nothing moves on a device that asks for less motion. | `lib/motion.ts`, `use-motion.ts`, `flame.tsx`, `rolling.tsx` |
| K1 | The periods of the statistics go back from today: 7 days, 30 days, 12 months, with a bar for each day, day and month (OI-13). "Tùy chọn" takes any days up to today, at most 3 years of them. Up to 31 days a bar is a day, up to 26 weeks a week, then a month; the first and the last one can be only a part. The numbers are compared with as many days before, those of the year with the same part of the year before. | `lib/statistics.ts` |
| K2 | Comparing uses the dates of the person looking for both, so that the bars stand side by side; a day still begins in the time zone of its owner (BR-33). | `StatisticsService.compare()` |
| K3 | Focus time has all that the tasks have (total, change, average, bars, labels) instead of one tile. The partner's private tasks are not counted, but the focus time on them is, as "Việc riêng tư" (OI-06). It and "Không có nhãn" come last. Percents are whole numbers and need not make 100 together, so that equal parts say the same. | `measure-card.tsx`, `labelShares()` |
| K4 | "Đúng hạn" is "–" while no task is completed, and 100% only when every task was on time. | `onTimeRate()` |
| K5 | A column is split by label, the one with the most in all the days at the bottom. The colours touch each other and have no numbers on them: the pointer and the arrow keys show the share of each label in a card beside the column. A press puts the labels of the column in place of those of all days, until it is pressed again. Labels of one colour differ in shade; of more than 7 the smallest are one part. When two people are compared, a column has the colour of its person. On phones their 30 days are two rows with the same scale. | `bar-chart.tsx`, `label-look.tsx` |
| K6 | On computers the charts take the height that the streaks leave, with the labels beside them. They stand beside each other from 1240 px and are larger from 1600 px, with the best day under the labels. | `stats-screen.tsx`, `label-panel.tsx` |
| K7 | "Ngày liên tiếp" has a card of its own: the days with a completed task, then up to 5 habits, the longest streak first; compared, for both people. A habit opens its details, on the side of its owner. | `streak-card.tsx` |
| K8 | `GET /api/statistics` takes `from` and `to` instead of `period`, and also returns `onTime`, `focusChange`, `today`, `recentDays` and the labels, days and sessions of each bar, more than SDD 4.3.31. `GET /api/statistics/compare` takes the partner as `ownerId`. New are `/api/statistics/completed` and `/api/statistics/focus`, for K10. | `server/dtos/statistics.ts` |
| K9 | Deleting the completed tasks (S4) takes them out of the statistics and the day streak too. | `StatisticsService` |
| K10 | A label opens what is behind it, for all days or for the pressed column: the completed tasks, the last one first, or the tasks its focus time went to, the most first. A task opens its details over the list (T14), and a change there changes the numbers. "Việc riêng tư" cannot be opened. | `label-popup.tsx` |
| K11 | Days are picked in one month: the first press is the start, the next one the end, and a day before the start takes its place. The month and the year over the days are two buttons, which show 12 months or 12 years instead. A press there takes all of it up to today, and then shows its days or months, for those who want a part of it; while the end is picked, only the end moves. The arrows turn what is shown: a month, a year or 12 years. The numbers change with "Xem". | `range-picker.tsx`, `span-pills.tsx`, `takeWhole()` |

### Added 25/12/2026

Approved by the project owner: a clickable sample showed them first, now the mockup does (rows "Theme Noel"). The
colour of the browser's bar in N1, the low windows of N2 and the 12 bulbs of N4 were chosen while coding and wait for a
confirmation.

| # | Rule | Where in code |
|---|------|---------------|
| N1 | For Christmas there are three palettes: "Đêm tuyết", which is the default, "Áo len" and "Đêm Noel", which is dark. "Ô liu", "Rừng xanh" and "Quán ăn" are hidden for now. Whoever has one of these saved sees "Đêm tuyết", and gets their own back once it is no longer `hidden`. The bar of the browser takes the colour of the top of the page. For the New Year there is one more (Y1). | `constants/palettes.ts` |
| N2 | It snows in the sidebar, on phones behind the title, and in the ring of a timer: the denser, the more of today's tasks are done, and fainter behind words. The page has a few large, pale crystals; that of "Đêm Noel" has white snow. All of it is behind words and cards, and windows and forms have none. In a low window the landscape of the sidebar sinks, so that it is not behind the small month. | `lib/snow.ts`, `components/noel/` |
| N3 | "Tuyết rơi" in Settings takes all the snow away, that of N6 too. The landscape and the stars stay. On a device that asks for less motion the snow stands still. | `settings.snowfall`, `use-palette.ts` |
| N4 | The progress of today is a string of lights with a bulb for each task, one more on with each that is done. Of more than 12 tasks a bulb stands for some; the last one is on only when all are done. | `ornaments.tsx` |
| N5 | The ring of a timer is a snow globe. The snow on its ground gets higher as the session goes on. | `snow-globe.tsx` |
| N6 | The last task of today, the last habit of the day and the end of a focus session bring much snow and stars over the whole screen, for some 4 seconds. Everything can be pressed meanwhile. For the habits it takes the place of the paper of H16. | `lib/snow-party.ts` |
| N7 | The days of the streak that goes on are a candy cane, in the list, in the details and in the statistics. The flame stays as it is (H16). | `habit-colors.ts` |
| N8 | Both pictures wear a hat, and the logo is two baubles. While one of the three palettes is on, the songs of the winter come before the others (T12). | `avatar.tsx`, `logo.tsx`, `songRound()` |

"Hôm nay" on computers, approved too: row "Hôm nay, cửa sổ rộng" of the mockup.

| # | Rule | Where in code |
|---|------|---------------|
| V1 | From 1180 px the partner's view has "Ngày của Linh" where the user's own tasks have their details: the session they are in and what they have focused today, the tasks of both by hour side by side, and the habits that are due today with their streaks. A label that filters the list does not filter these. It never says that both are free: private tasks of the partner are not told (BR-05). | `partner-day.tsx` |
| V2 | From 1360 px the tools are in two rows and the list is in two columns. The groups stay whole and in their order, and they are only divided again when one comes or goes, so nothing moves to the other column while tasks are ticked. The panel is 27% of the window, from 360 to 480 px. | `task-list-screen.tsx`, `cutInTwo()` |
| V3 | "Hôm nay" and the screens under it have the small month of the calendar in the sidebar too (C1). A day opens the calendar there. | `today-month.tsx` |

Error reports, asked for by the project owner. How they work was chosen while coding and waits for a confirmation.

| # | Rule | Where in code |
|---|------|---------------|
| E1 | An error that the code does not expect goes to Sentry, from the server and from the browser. A refusal (wrong input, not signed in, not found) and a lost network are none, nor is a change of screen that the browser dropped because the page was hidden, nor a Service Worker that the robot of Google refuses. The browser loads Sentry three seconds after the page, or at the first error, and sends its reports through `/api/problems`, so that an ad blocker does not stop them. The same error is sent once an hour, and no more than 20 of them: the free plan takes 5,000 a month. No screen changes. | `lib/report-problem.ts`, `server/http/report-problem.ts` |
| E2 | A report is built anew from the fields named in the code: the error and its place in `src/`, the path of the page with `:id` for ids, the browser, the version, and the requests just before. Texts in quotation marks, e-mail addresses and ids are cut out of messages. So no names of tasks, nothing typed or pressed, no rows of the database, no cookies and no IP addresses are in it. Everything else that the text of an error says is sent, so an error never gets a person's words without quotation marks. | `lib/problem-report.ts` |
| E3 | `GET /api/health` answers 200 while the website reaches its database, otherwise 503, and tells nothing else. | `app/api/health` |

### Added 26/12/2026

The introduction, the pages for errors and the form of a task (F1) are approved by the project owner: the mockup shows
them. What is under "while coding" was chosen then and waits for a confirmation.

| # | Rule | Where in code |
|---|------|---------------|
| G1 | Who is not signed in gets `/login`: what the app does, with the sign-in button at the beginning and at the end. Its title, in English for Vietnamese too, and the letter under it are the owner's own, and the same on computers and phones; the name of the app is small there. The samples in it are parts of the app itself, and it has the palette that the device had last. | `components/landing/` |
| G2 | On phones a frame before the button says how the app gets on the home screen. It comes first, because on an iPhone the app there has a sign-in of its own, apart from Safari. Chrome on Android lets the page ask by itself after a while: then one button takes the place of the steps. | `guide.tsx` |
| G3 | Inside Zalo, Messenger and other apps Google lets nobody sign in. There the frame says how to open the page in the browser, or copies the address, and the button is not shown. What someone holds is read from the `user-agent`. | `guide.tsx`, `lib/visitor.ts` |
| G4 | Opened from the home screen, the page is only the name, the title and the button. | `first-screen.tsx` |
| G5 | While coding: the tick after "Sao chép" and the line when it fails, "Chrome" instead of "Safari" on Android, and the error of the sign-in on the page of G4. | `guide.tsx`, `sign-in.tsx` |
| G6 | An iPhone draws the part with the clock itself, and gives it only one colour. It is that of what is right under it, on every screen and while it scrolls: the night, the page, or the page behind a window. The strings of the logo come out of the dark there, and the app does not bounce at its ends. | `top-edge.tsx`, `globals.css` |
| G7 | The page of a phone begins under the clock: the 44 px that the boards have for it are not in the app. Over the title of a tab 12 px are left, for the hat on the picture beside it, and the hearts of "Áo len" are beside the title instead of over it. The settings leave 12 px of the page too: a press there closes them. | `--clock` and `--top` in `globals.css`, `night-sky.tsx` |
| G8 | While coding: on iPhones the letters in a field are at least 16 px. In smaller ones the phone enlarges the whole page while someone types, and leaves it so. | `globals.css` |
| G9 | The app is called "Couple Management App" (it was "Cúp pồ" until 2026-12-27). While coding: where that has no room it is "Couple": under its icon on a phone, on the button that installs it, and in the settings of the phone. Beside the logo in the sidebar it has two lines, and the moon is in the corner over them. What only the code sees keeps `cuppo` in its name. | `constants/app.ts`, `app-shell.tsx` |
| F1 | The form of a task has the same fields on phones and on computers, there in two columns. The sub-tasks, the end of a series ("Không bao giờ", "Đến ngày", "Sau số lần") and on computers "Cả ngày", "Riêng tư", "Hằng ngày" and "Hằng tháng" had been left out since 23/12/2026. | `task-form.tsx`, `subtask-fields.tsx` |
| F2 | While coding: Enter in a sub-task goes on to a new one below it, and does not save the form. One without a name is not saved, a done one keeps its tick. "Đến ngày" begins with the day a month after the first one. | `subtask-fields.tsx`, `endOn()` |
| L1 | "Xin lỗi, màn này bị lỗi" takes the place of a screen that broke, or of a form over it. The sidebar and the tabs go on working, and the error is reported (E1). "Thử lại" reads the data of the screen again, "Về trang chính" loads the app from its start. | `app/(main)/error.tsx` |
| L2 | "Chưa lấy được dữ liệu" takes the place of all screens when the server fails while it is asked who is signed in. | `useServerTrouble()` |
| L3 | "Không có trang này" is for who is signed in. Others get the introduction from any address. | `app/not-found.tsx` |
| L4 | While coding: when what is around the screens broke, L1 is on the whole page, with the name of the app. Every screen brings the words of these pages with it, their picture is fetched only for a problem: without it they are complete too. | `app/error.tsx`, `app/global-error.tsx`, `problem-page.tsx` |

The app in three languages: the plan is approved by the project owner, and the mockup shows where the language is chosen.

| # | Rule | Where in code |
|---|------|---------------|
| W1 | The app is in Vietnamese, English and German. Everyone has a language of their own, the two of a couple may have different ones. It is chosen in Settings, in the menu behind the picture and on the introduction. | `settings.language`, `language-field.tsx` |
| W2 | The accounts from before stay in Vietnamese until someone changes it. A new one has the language in which its owner signed in. Who comes for the first time gets the language of the device, or English if the app does not have it. | `languageOfDevice()`, `bootstrapProfile()` |
| W3 | Dates are written as the language does ("12 tháng 12", "12 December", "12. Dezember"), and a day has 24 hours in all of them. The first day of the week and the time zone stay as in Settings. What people wrote, the names of the songs and that of the app are not translated. | `i18n/vi.tsx`, `en.tsx`, `de.tsx` |
| W4 | While coding: a device keeps its language in the cookie `cuppo-language`, and the introduction comes from the server in it. The screens come in Vietnamese for everybody, so that they are ready before anyone asks; in another language the words are not seen until its own are there. Under "Hôm nay" on phones the weekday is short in English and German, to leave the trees beside it alone. | `in-language.tsx`, `saved-language.ts` |

### Added 27/12/2026

Reminders: built from the plan of 24/12/2026 on the word of the project owner, and drawn first (boards "Nhac…").

| # | Rule | Where in code |
|---|------|---------------|
| P1 | What reminds: a task at "Nhắc trước", one for the whole day at the hour of Settings, a habit at its time, the end of a session of the timer. Not what is done, complete, archived, stopped or paused. | `private.due_reminders()` |
| P2 | Only the devices of the owner get it, never those of the partner. The name of a private task is not in it, as others may see the locked phone. | `take_due_reminders()`, `reminder-message.ts` |
| P3 | Nothing is planned ahead: every ten seconds the database works out what is due. So a changed time, zone, rule or language counts at once, and there is no list that could be wrong. It calls the website only when something is due. | `private.call_dispatch()` |
| P4 | A task that repeats reminds on each of its days, also when the one before was not ticked. | `private.is_later_day()` |
| P5 | What could not be sent is tried again every minute, for ten minutes. A device that the push service does not know any more is forgotten. | `reminder-service.ts` |
| P6 | An open app rings by itself at the end of a session. Every device is told as well, also when an app has saved the session by then, at most 15 seconds late. | `session-end.tsx`, `private.call_dispatch()` |
| P7 | A device is turned on in Settings and gets a first notification at once; if that fails it stays off, and so it does when the push service of the browser has not answered in 30 seconds. It says that it is still there each time the app opens. Signing out turns it off, and a device where somebody else signs in reminds of theirs only. A person has up to 10. | `lib/device.ts`, `device-service.ts` |
| P8 | The partner cannot learn from the rules of repeating tasks that there is a private one. | `recurrences_select` |
| P9 | An all-day task has three choices: "Không nhắc", "Đúng ngày" and "Trước 1 ngày", both at the hour of Settings. "15 phút" from when it had a time means its day. The partner sees the day without the hour, which is not theirs to know. | `allDayLead()`, `reminderLabel()` |
| P10 | Where a device cannot be turned on, its switch is faded, with why and with the steps out of it: an iPhone needs the app on its home screen, and what the person refused is undone in the settings of the phone or of the browser. | `use-device-row.tsx` |
| P11 | Under a reminder in a form it says so while none of the person's devices is on, with the button to turn this one on. | `device-hint.tsx` |
| P12 | A link to the app in a chat shows the words that the project owner wrote for the first screen. Whoever does not say their language, as the robots of the chats, gets the Vietnamese ones. | `(auth)/login/page.tsx` |

To try them on a computer, run `npm run reminders` beside `npm run dev`. The first time it makes the missing keys in
`.env.local`.

Without a connection (UC-38): on the boards from the beginning ("HomNayOffline", "WebHomNayOffline").

| # | Rule | Where in code |
|---|------|---------------|
| O1 | A line lies over every screen: "Đang offline, cập nhật lúc 19:42". The time is that of the oldest answer on the screen. From another day the date stands beside it; when nothing is known it is only "Đang offline". | `shell/offline.tsx` |
| O2 | What counts is an answer of the server, not what the browser thinks: behind a VPN or in a tunnel a network can swallow everything. When a request fails, or is silent for 3 seconds, the app asks for a small file, and is offline without an answer in 5 seconds. A question that fails at once is asked again after a second: on the way from Wi-Fi to the mobile network, and when a phone wakes up, everything fails for a moment. In the background it is never offline. Once it is, it asks again every 10 seconds, and at once when it comes to the front. | `lib/connection.ts` |
| O3 | The app opens without a connection. Once someone is signed in, the service worker keeps the five tabs, the history, the search and one page for any task or habit, with nothing of anyone in them. They are taken when a page does not come in 5 seconds; one that is only slow is waited for. The number of the build, which every page has in it, tells that a page is of this version; with Skew Protection of Vercel, which this project does not have, it would not be there. Any other address opens "Hôm nay". | `app/sw.ts`, `lib/kept-pages.ts` |
| O4 | The last 60 answers of the server stay on the device, for the two people they are about. Some seconds after it was opened the app also reads what the tabs begin with. Signing out deletes them, and so do another partner (BR-41) and a version of the app in which they look different. What was searched for and the codes to pair with are not kept. | `lib/kept-answers.ts`, `use-kept-tabs.ts` |
| O5 | Nothing can be changed, and nothing is saved for later (BR-36). A press on what changes something only says "Cần kết nối mạng để thay đổi."; what adds something is faded too. In the code both have `data-changes`. An open form stays as it is, and saving it says "Cần kết nối mạng để lưu." | `lib/refusal.ts`, `shell/offline.tsx` |
| O6 | The rest goes on: the tabs, the labels over the list, the sorting, the running timer with its bell at the end, silencing the music, copying the code to pair with, and turning the reminders of this device off. | `use-tasks.ts`, `session-end.tsx` |
| O7 | While coding: on phones a task opens as a popup instead of its page (T14). One that the device does not have says "Không tải được việc này." and not that it is gone. Missing without a connection are the search and what was never opened, as the details of a habit or a month far away. | `task-link.tsx`, `isGone()` |

### Added 28/12/2026

| # | Rule | Where in code |
|---|------|---------------|
| A1 | The cookies of the session are for the server alone: no script of a page can read them, and they only travel encrypted. Nobody has to sign in again; a session from before gets such cookies when it is renewed, which is after an hour at the latest while the app is used. The cookies with which a sign-in starts are the browser's own. | `persistence/session-cookie.ts` |
| A2 | A nickname is for one partner, and goes when the two are not a couple any more, also when the partner was taken out. | `private.forget_nickname()` |
| A3 | The letter of the owner is on phones too, under the title. The night there is as high as its words, which need more lines in German and on a narrow phone. While coding: the button to sign in is lower now, so when that failed, the page moves until it can be read why. | `first-screen.tsx`, `sign-in.tsx` |

### Added 01/01/2027

Approved by the project owner, first as a clickable sample and then as it is built; the mockup shows it too (rows "Theme
Năm mới"). Three things are not in the sample: the smaller picture of Y2, the sights of the screens under a tab and "Pháo
hoa" in the menu of the account.

| # | Rule | Where in code |
|---|------|---------------|
| Y1 | "Năm mới" is a fourth palette beside those of Christmas (N1), with the year 2027 in it. The default stays "Đêm tuyết". | `constants/palettes.ts` |
| Y2 | It has New Year's Eve in Hanoi where the others have their landscape: in the sidebar, and on phones behind the title. Each tab has a sight of its own: Hồ Gươm, Khuê Văn Các, Bưu điện Hà Nội, cầu Long Biên and chùa Một Cột. Two goats, as it is their year, walk from one to the next with the balloons of the year; the screens under a tab keep its sight. Where a title has little room over or beside it, as in the browser of a phone or on a narrow one, the picture is smaller. The landing page and the pages of an error keep their snow, in the colours of the palette. | `lib/new-year/`, `components/new-year/` |
| Y3 | The more of today's tasks are done, the more fireworks there are, and the larger. They light what is under them, and are fainter behind words. There are never more than three flashes in a second. | `fireworks.ts`, `shows.ts` |
| Y4 | "Pháo hoa" in Settings takes all fireworks and the falling petals away, and what Y6 and Y7 bring. The city and the peach blossom stay. On a device that asks for less motion everything stands still. | `settings.fireworks`, `use-palette.ts` |
| Y5 | The progress of today is a string of firecrackers that burns towards a rocket and leaves red paper behind. When all tasks are done the rocket goes up. | `firecrackers.tsx` |
| Y6 | A task or a habit that is done throws sparks, and a rocket goes up over the city. A sub-task does not. | `cheer()` |
| Y7 | The last task of today, the last habit of the day and the end of a focus session turn the whole page to night for some 6 seconds, and the last sparks write "2027", beside a window that is open. A touch ends it, and what was touched still works. | `lib/new-year/party.ts` |
| Y8 | The ring of a timer shows the last minutes of the year by the lake: its clock has as long to midnight as the session, and more and more windows are lit. | `lib/new-year/midnight.ts` |
| Y9 | The days of the streak that goes on are cloth with peach blossom (N7), both pictures wear a leaf hat, the logo is two lanterns, and the dark button of a screen has a sprig on its corner. | `new-year.css`, `ornaments.tsx`, `logo.tsx` |
| Y10 | Only a device with this palette fetches the drawings. They are made there, in the colours of the palette; until then there is an empty night. It shows 60 pictures a second, and a weak device 30. Where the graphics chip has no room for the glow, the fireworks are drawn without it. | `lib/new-year-show.ts`, `loop.ts`, `light.ts` |

### Added 02/01/2027

"Học cùng", a focus session of both at once. Approved by the project owner as a clickable sample; the mockup shows it too
(rows "Học cùng nhau"). In the sample only an invitation sent a notification; the two others of J8, and J9, came while coding.

| # | Rule | Where in code |
|---|------|---------------|
| J1 | Beside "Bắt đầu" of a Pomodoro or "Tùy chỉnh" is "Học cùng". It invites the partner for 10 minutes, and can be taken back. Once the partner comes in, both count 3, 2, 1 and begin. Each has their own task, music and statistics. There is one session of both at a time; if both invite, that is a yes. | `change_shared_session()`, `timer/together.tsx` |
| J2 | The invitation opens on every screen. "Để sau" says no; a touch beside it only closes it, and it can be opened again on the timer. With "Học trước" the one who invited begins alone, and the partner can still come in. | `Invitation`, `countdown.tsx` |
| J3 | Who already studies can invite too, and the partner can come into a session they see (T5) without being asked. It ends for both at once. Only the minutes from then on count for who came later; a session of their own stops, and is not counted. | `timer_sessions.full_minutes` |
| J4 | Who pauses it, pauses it for both, and either of them can go on. The timer says who it was. | `change_timer_session()` |
| J5 | At its end both are asked, and whoever presses begins what follows for both: a break at once, focus after 3, 2, 1. Who says "Để sau" is out, and the other can go on alone. After an hour it is too late. "Tự chạy phiên kế tiếp" is for sessions alone. | `session-end.tsx` |
| J6 | Who leaves, leaves alone: for the other the clock goes on. As with "Dừng" it is not counted for who left, which is why the app asks first. It does not ask in a break. | `LeaveDialog`, `private.close_shared()` |
| J7 | The minutes of focus and rest and "Phiên n/4" are those of the one who invited. A private task is "Việc riêng tư" for the partner. | `private.cycle_position()`, `shared_session()` |
| J8 | The devices of the partner get a notification when they are invited, when their invitation is accepted and when what follows has begun. The last one takes the place of the one before. An open app also says in a line what the partner has done. | `push/partner-message.ts`, `partner-notice-service.ts`, `TogetherNews` |
| J9 | An open app asks what the partner has done: every 1.5 s while it waits for an answer, every 5 s in a session of both (15 s if nobody looks at it), and otherwise every 15 s as long as it is seen. Until something changes the answer is empty. A notification makes it ask at once. The free plan of Vercel has a million calls a month and counts one that goes through the proxy twice, so this one goes past it. | `lib/together.ts`, `GET /api/timer/together`, `proxy.ts` |
