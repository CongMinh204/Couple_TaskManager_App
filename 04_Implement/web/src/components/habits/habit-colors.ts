import type { HabitColor } from "@/shared/habit-schema";

/** A surface in the colour of a habit. */
export const HABIT_FILL: Record<HabitColor, string> = {
  "accent-2": "bg-accent-2",
  accent: "bg-accent",
  ink: "bg-ink",
  muted: "bg-track",
  orange: "bg-label-orange",
  pink: "bg-label-pink",
  purple: "bg-label-purple",
  blue: "bg-label-blue",
  green: "bg-label-green",
  brown: "bg-label-brown",
};

/** The same for the streak that goes on: at Christmas a candy cane, at New Year cloth with flowers, and a light in the colour of `--gleam` on it. */
export const HABIT_STREAK: Record<HabitColor, string> = {
  "accent-2": "bg-accent-2 candy",
  accent: "bg-accent candy",
  ink: "bg-ink [--gleam:var(--paper)]",
  muted: "bg-track",
  orange: "bg-label-orange candy",
  pink: "bg-label-pink candy",
  purple: "bg-label-purple candy",
  blue: "bg-label-blue candy",
  green: "bg-label-green candy",
  brown: "bg-label-brown candy",
};

/** What is written on it. */
export const HABIT_ON: Record<HabitColor, string> = {
  "accent-2": "text-on-accent-2",
  accent: "text-on-accent",
  ink: "text-paper",
  muted: "text-ink",
  orange: "text-on-label-orange",
  pink: "text-on-label-pink",
  purple: "text-on-label-purple",
  blue: "text-on-label-blue",
  green: "text-on-label-green",
  brown: "text-on-label-brown",
};

/** The days of an earlier streak: the same colour, thinned, with ink on it. */
export const HABIT_PALE: Record<HabitColor, string> = {
  "accent-2": "bg-[color-mix(in_srgb,var(--accent-2)_35%,var(--surface))]",
  accent: "bg-[color-mix(in_srgb,var(--accent)_32%,var(--surface))]",
  ink: "bg-[color-mix(in_srgb,var(--ink)_30%,var(--surface))]",
  muted: "",
  orange: "bg-[color-mix(in_srgb,var(--label-orange)_35%,var(--surface))]",
  pink: "bg-[color-mix(in_srgb,var(--label-pink)_35%,var(--surface))]",
  purple: "bg-[color-mix(in_srgb,var(--label-purple)_35%,var(--surface))]",
  blue: "bg-[color-mix(in_srgb,var(--label-blue)_35%,var(--surface))]",
  green: "bg-[color-mix(in_srgb,var(--label-green)_35%,var(--surface))]",
  brown: "bg-[color-mix(in_srgb,var(--label-brown)_35%,var(--surface))]",
};

/** The line around today once it is done: in the colour of the number, which can be read on the fill. */
export const HABIT_RING: Record<HabitColor, string> = {
  "accent-2": "shadow-[inset_0_0_0_2px_var(--ink)]",
  accent: "shadow-[inset_0_0_0_2px_var(--ink)]",
  ink: "shadow-[inset_0_0_0_2px_var(--paper)]",
  muted: "shadow-[inset_0_0_0_2px_var(--ink)]",
  orange: "shadow-[inset_0_0_0_2px_var(--on-label-orange)]",
  pink: "shadow-[inset_0_0_0_2px_var(--on-label-pink)]",
  purple: "shadow-[inset_0_0_0_2px_var(--on-label-purple)]",
  blue: "shadow-[inset_0_0_0_2px_var(--on-label-blue)]",
  green: "shadow-[inset_0_0_0_2px_var(--on-label-green)]",
  brown: "shadow-[inset_0_0_0_2px_var(--on-label-brown)]",
};
