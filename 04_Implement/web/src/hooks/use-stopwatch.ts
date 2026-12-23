"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";

/** UC-23. Kept on this device only (SDD 3.6.1), so it runs on while other screens are open. */
const KEY = "cuppo-stopwatch";

const schema = z.object({
  /** Set while it runs, in ms. */
  startedAt: z.number().nullable(),
  /** Total time once it is stopped, in ms. */
  elapsed: z.number(),
  /** Length of each lap, oldest first. */
  laps: z.array(z.number()),
});
export type StopwatchState = z.infer<typeof schema>;

const ZERO: StopwatchState = { startedAt: null, elapsed: 0, laps: [] };
const listeners = new Set<() => void>();
let stored: string | null = null;
let state = ZERO;

function readStorage(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // Storage is blocked: the stopwatch works until the page is reloaded.
  }
}

function read(): StopwatchState {
  const raw = readStorage();
  if (raw !== stored) {
    stored = raw;
    try {
      state = schema.parse(JSON.parse(raw ?? "null"));
    } catch {
      state = ZERO;
    }
  }
  return state;
}

function write(next: StopwatchState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // See readStorage.
  }
  stored = readStorage();
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange); // Another tab of this browser.
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useStopwatch(): StopwatchState {
  return useSyncExternalStore(subscribe, read, () => ZERO);
}

export function elapsedAt(watch: StopwatchState, now: number): number {
  return watch.startedAt === null ? watch.elapsed : Math.max(0, now - watch.startedAt);
}

export function startStopwatch() {
  write({ ...ZERO, startedAt: Date.now() });
}

export function addLap() {
  const watch = read();
  if (watch.startedAt === null) return;
  const before = watch.laps.reduce((sum, lap) => sum + lap, 0);
  write({ ...watch, laps: [...watch.laps, elapsedAt(watch, Date.now()) - before] });
}

export function stopStopwatch() {
  const watch = read();
  write({ ...watch, startedAt: null, elapsed: elapsedAt(watch, Date.now()) });
}
