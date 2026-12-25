import type { HabitColor } from "@/shared/habit-schema";

/** A surface in the colour of a habit. */
export const HABIT_FILL: Record<HabitColor, string> = {
  "accent-2": "bg-accent-2",
  accent: "bg-accent",
  ink: "bg-ink",
  muted: "bg-track",
};

/** The same for the streak that goes on: at Christmas a candy cane, with a light in the colour of `--gleam` on it. */
export const HABIT_STREAK: Record<HabitColor, string> = {
  "accent-2": "bg-accent-2 candy",
  accent: "bg-accent candy",
  ink: "bg-ink [--gleam:var(--paper)]",
  muted: "bg-track",
};

/** What is written on it. */
export const HABIT_ON: Record<HabitColor, string> = {
  "accent-2": "text-on-accent-2",
  accent: "text-on-accent",
  ink: "text-paper",
  muted: "text-ink",
};

/** The days of an earlier streak: the same colour, thinned, with ink on it. */
export const HABIT_PALE: Record<HabitColor, string> = {
  "accent-2": "bg-[color-mix(in_srgb,var(--accent-2)_35%,var(--surface))]",
  accent: "bg-[color-mix(in_srgb,var(--accent)_32%,var(--surface))]",
  ink: "bg-[color-mix(in_srgb,var(--ink)_30%,var(--surface))]",
  muted: "",
};
