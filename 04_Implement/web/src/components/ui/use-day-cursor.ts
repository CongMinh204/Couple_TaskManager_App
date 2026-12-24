"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { addDays, addMonths, weekRange } from "@/lib/calendar";

/** Days that an arrow key moves by. */
const STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/** Puts the focus on a day of a month grid, whose buttons have their day in `data-date`. */
export function focusDay(grid: HTMLElement | null, date: string) {
  grid?.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus({ preventScroll: true });
}

/**
 * The keys of a month: the arrows, Home and End within the week, Page Up and Page Down to the same day of another
 * month. The cursor is the day they start from; its month is the one on screen. Nothing goes beyond `last`.
 */
export function useDayCursor(first: string, weekStart: number, last?: string) {
  const [cursor, setCursor] = useState(first);
  const gridRef = useRef<HTMLDivElement>(null);
  const until = (day: string) => (last && day > last ? last : day);
  const goBy = (months: number) => setCursor(until(addMonths(cursor, months)));
  const onKeyDown = (e: KeyboardEvent) => {
    const week = weekRange(cursor, weekStart);
    const to =
      e.key in STEP
        ? addDays(cursor, STEP[e.key])
        : { PageUp: addMonths(cursor, -1), PageDown: addMonths(cursor, 1), Home: week.from, End: week.to }[e.key];
    if (!to) return;
    e.preventDefault();
    flushSync(() => setCursor(until(to)));
    focusDay(gridRef.current, until(to));
  };
  return { cursor, setCursor, goBy, gridRef, onKeyDown };
}
