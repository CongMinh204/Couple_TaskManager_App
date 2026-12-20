# Cúp pồ UI design v1

> **Outdated.** The current mockup is https://claude.ai/artifact/9Jbj9dKvWHvrzf1tA4Ravv (3 colour palettes, no light/dark mode, pairing with an invite code). This folder is the old v1, kept for reference.

Interactive mockup of every screen in the SRS (SC-01 to SC-15), plus the design system. Status: **draft, waiting for aiden's review. No app code yet.**

## How to view

1. Double-click `index.html` (Chrome, Edge or Safari). It needs internet only for the font (Be Vietnam Pro); without internet it falls back to the system font.
2. Use the bar at the top:
   - **Screens / Design system** switches between the mockup and the design-system page.
   - **Frame: Phone / Computer** shows the same app in a phone frame or in a 1280 × 800 browser window.
   - **Theme: Light / Dark / System** and **Accent** (the 5 accent colours) change the whole mockup.
3. Pick a screen in the left list (on a phone, use the drop-down). Each screen has short notes on the left.
4. **Reviewer controls** show states that are hard to reach by hand: Partner view (read-only, private tasks hidden, times converted), Offline (banner MSG05, changes blocked with MSG21), Session end (MSG11 dialog), Login refused (MSG01).

Everything is clickable: tick tasks, swipe a row left to delete (phone), Undo, open details, add/edit tasks and habits with validation (MSG02, MSG03, MSG19), run the Pomodoro and the stopwatch with laps, check in habits, fill past habit days, switch Month/Week, compare two people in Statistics, manage labels, export. Data is sample data and resets on reload.

`previews/` holds screenshots for a quick look without opening the file.

## Colour allocation

Source: the two palettes aiden sent (codes checked against the images).

| Role | Light theme | Dark theme |
|---|---|---|
| Background | Citrus Cream #FFEEE9 | Graphite Shadow #15161B |
| Text | Graphite Shadow #15161B (16.1:1) | Vintage Beige #E9E9C7 (14.6:1) |
| Secondary text | #5F5753 (6.3:1) | #A3A38E (7.0:1) |
| Segmented tracks | Vintage Beige #E9E9C7 | #30323A |

The 5 accent colours (Settings > Màu nhấn): Jungle Green (default), Hunter Green, Lime Zest, Lemon Gold, Pumpkin Spice. Each has a **fill** (large areas, with its own text colour) and an **ink** (ticks, bars, rings, icons on the page background). All pairs pass WCAG AA; the full table with ratios is on the Design system page.

| Accent | Light fill / text | Light ink | Dark fill / text | Dark ink |
|---|---|---|---|---|
| Jungle Green | #04550F / #FFEEE9 · 8.1 | #04550F · 8.1 | #5BBE68 / #15161B · 7.8 | #5BBE68 · 7.8 |
| Hunter Green | #30673A / #FFEEE9 · 6.0 | #30673A · 6.0 | #86B88F / #15161B · 8.0 | #86B88F · 8.0 |
| Lime Zest | #B7C83E / #15161B · 9.8 | #5B6613 · 5.6 | #B7C83E / #15161B · 9.8 | #B7C83E · 9.8 |
| Lemon Gold | #E3BD28 / #15161B · 10.0 | #7A5E00 · 5.4 | #E3BD28 / #15161B · 10.0 | #E3BD28 · 10.0 |
| Pumpkin Spice | #E3792F / #15161B · 6.1 | #A4470A · 5.4 | #E3792F / #15161B · 6.1 | #E3792F · 6.1 |

## Style and motion

- Minimal: flat cards with 1 px hairlines, shadows only on floating elements (FAB, sheets, dialogs, toasts). One typeface, Be Vietnam Pro, with tabular numbers.
- Smooth: only `transform` and `opacity` animate; one easing curve `cubic-bezier(.2,.8,.2,1)`; durations 120 ms (press), 200 ms (toggles, chips), 320 ms (screens, sheets, tick drawing), 1 s linear (timer ring). System "reduce motion" turns animation off.
- Phone below 880 px: bottom tab bar, "+" button, bottom sheets, swipe to delete. Computer: left sidebar, list + detail side by side, dialogs, hover trash button.

## Questions for aiden (not added to the design without approval)

1. The palettes have no red. Delete, overdue and error text use a proposed brick red (#B42318 light, #FF8B7A dark). Keep it, or use Pumpkin Spice?
2. Default accent Jungle Green; on computers the tab bar becomes a left sidebar and task details open in a side panel. OK?
3. Can a single-count habit check-in be undone by tapping again? The SRS does not say, so the mockup only marks it done.
4. Open issues OI-01 to OI-14 from the SRS are shown as placeholders and marked on each screen (for example reminder choices OI-02, focus-history tiles OI-10, chart grouping OI-13, computer delete OI-14).

## Files

- `index.html`: the whole mockup and design-system page in one file.
- `previews/*.png`: screenshots (phone light, phone dark with interactions, computer).
