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
["Cúp pồ mockup"](https://claude.ai/artifact/9Jbj9dKvWHvrzf1tA4Ravv), with nothing changed.

- Read both boards of the screen before coding: `Web…` (1280 wide) and the phone board (390 × 844). Copy layout,
  order, sizes, spacing, texts, icons and which controls exist. The computer layout starts at 880px.
- Do not add, drop, move or reword anything on your own, even when the SRS or SDD lists it. If a board lacks a
  function or a state (empty, error, loading, read-only), report it, have the board changed and approved, then code it.
- The boards are 1280 wide. Windows from 1360px (variant `wide:`) are filled too: no large empty area beside or under
  the content (README, C5).
- Dates, times and lists use the pickers in `src/components/ui`, never those of the browser: they do not follow the
  palette (README, C6).
- Use the palette tokens in `src/app/globals.css` for colours, never fixed hex values. The app has six palettes and
  shows the three for Christmas for now (README, N1). Most boards still have the hidden "olive": take the layout from
  them, and what Christmas adds from the rows "Theme Noel". Look at a changed screen in all three; "Đêm Noel" is dark.
- When done, compare the screen with the board side by side at the same size, on web and phone, and fix every difference.
