"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { addDays, addMonths, weekRange } from "@/lib/calendar";

/** How many cells an arrow key moves by, with so many of them in a row. */
const arrowKeys = (row: number): Record<string, number> => ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -row, ArrowDown: row });
const DAYS = arrowKeys(7);
/** Twelve months or years, three in a row. */
const TWELVE: Record<string, number> = { ...arrowKeys(3), PageUp: -12, PageDown: 12 };

/** Puts the focus on a day of a month grid, whose buttons have their day in `data-date`. */
export function focusDay(grid: HTMLElement | null, date: string) {
  grid?.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus({ preventScroll: true });
}

/**
 * The keys of a month: the arrows, Home and End within the week, Page Up and Page Down to the same day of another
 * month. The cursor is the day they start from; its month is the one on screen. Nothing goes beyond `last`.
 * `cellMonths`: the grid has whole months (1) or years (12) instead of days, each with that same day in it.
 */
export function useDayCursor(first: string, weekStart: number, last?: string, cellMonths = 0) {
  const [cursor, setCursor] = useState(first);
  const gridRef = useRef<HTMLDivElement>(null);
  const until = (day: string) => (last && day > last ? last : day);
  /** The same day so many months on. */
  const inMonths = (months: number) => until(addMonths(cursor, months));
  const goBy = (months: number) => setCursor(inMonths(months));
  const dayAt = (key: string) => {
    if (cellMonths) return key in TWELVE ? addMonths(cursor, cellMonths * TWELVE[key]) : undefined;
    if (key in DAYS) return addDays(cursor, DAYS[key]);
    const week = weekRange(cursor, weekStart);
    return { PageUp: addMonths(cursor, -1), PageDown: addMonths(cursor, 1), Home: week.from, End: week.to }[key];
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const to = dayAt(e.key);
    if (!to) return;
    e.preventDefault();
    flushSync(() => setCursor(until(to)));
    focusDay(gridRef.current, until(to));
  };
  return { cursor, setCursor, inMonths, goBy, gridRef, onKeyDown };
}
