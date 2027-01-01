<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI code follows the mockup 100%

Rule from the project owner (23/12/2026): a screen is coded exactly as its boards in the mockup
["Couple Management App mockup"](https://claude.ai/artifact/9Jbj9dKvWHvrzf1tA4Ravv), with nothing changed.

- Read both boards of the screen before coding: `Web…` (1280 wide) and the phone board (390 × 844). Copy layout,
  order, sizes, spacing, texts, icons and which controls exist. The computer layout starts at 880px.
- Do not add, drop, move or reword anything on your own, even when the SRS or SDD lists it. If a board lacks a
  function or a state (empty, error, loading, read-only), report it, have the board changed and approved, then code it.
  What the app can already do stays in it meanwhile (next section).
- The boards are 1280 wide. Windows from 1360px (variant `wide:`) are filled too: no large empty area beside or under
  the content (README, C5).
- Dates, times and lists use the pickers in `src/components/ui`, never those of the browser: they do not follow the
  palette (README, C6).
- Use the palette tokens in `src/app/globals.css` for colours, never fixed hex values. The app has seven palettes and
  shows four for now: three for Christmas and "Năm mới" (README, N1 and Y1). Most boards still have the hidden "olive":
  take the layout from them, and what the others add from the rows "Theme Noel" and "Theme Năm mới". Look at a changed
  screen in all four; "Đêm Noel" is dark.
- When done, compare the screen with the board side by side at the same size, on web and phone, and fix every difference.

## No feature goes without the owner's word

Rule from the project owner (26/12/2026): whoever wants to remove or hide a feature tells the owner first.

- A feature is all that a person can see or do: a screen, a field, a button, a choice in a list, a setting, a number.
- Ask in a question of its own, not in a line of a report: what goes, on which device, why, and what happens to the data
  people have in it. No answer is not a yes.
- A board of the mockup that lacks a feature is no reason to take it out: the board is wrong, not the app.
- Before a screen is rebuilt, list all that the old one can do. Afterwards go through the list on both devices.
