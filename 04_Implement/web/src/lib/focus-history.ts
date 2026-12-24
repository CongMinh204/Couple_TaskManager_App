import type { HistorySessionDto } from "@/server/dtos/timer";
import { localDate } from "./task-groups";

/** Keys of the two rows that are not a task: the partner's private tasks, and sessions without a task. */
export const PRIVATE = "private";
export const NO_TASK = "none";

/** What is asked of a session to tell where its time went. */
interface TimedSession {
  minutes: number;
  task: { id: string; seriesId: string | null } | null;
  isPrivate?: boolean;
}

/** One row of Focus History (SC-08): a task, or all occurrences of one that repeats. */
export interface FocusShare<S extends TimedSession = HistorySessionDto> {
  /** Id of the task or of its series, `PRIVATE` or `NO_TASK`. */
  key: string;
  /** The task of the latest session. */
  task: S["task"];
  minutes: number;
  /** A whole number; the rows make 100 together. */
  percent: number;
  /** Newest first. */
  sessions: S[];
}

/** Rounds shares of a whole so that they still make 100 (largest remainder). */
export function wholePercents(parts: number[]): number[] {
  const sum = parts.reduce((a, b) => a + b, 0);
  if (!sum) return parts.map(() => 0);
  const exact = parts.map((p) => (100 * p) / sum);
  const whole = exact.map(Math.floor);
  const left = 100 - whole.reduce((a, b) => a + b, 0);
  const byRest = exact.map((_, i) => i).sort((a, b) => exact[b] - whole[b] - (exact[a] - whole[a]));
  for (const i of byRest.slice(0, left)) whole[i]++;
  return whole;
}

const LAST = [PRIVATE, NO_TASK];

/** Where the time went: the task with the most time first, what has no name last. `sessions` is newest first. */
export function focusShares<S extends TimedSession>(sessions: S[]): FocusShare<S>[] {
  const rows = new Map<string, FocusShare<S>>();
  for (const session of sessions) {
    const task: S["task"] = session.task;
    const key = task ? (task.seriesId ?? task.id) : session.isPrivate ? PRIVATE : NO_TASK;
    const row = rows.get(key) ?? { key, task, minutes: 0, percent: 0, sessions: [] };
    row.minutes += session.minutes;
    row.sessions.push(session);
    rows.set(key, row);
  }
  const list = [...rows.values()].sort((a, b) => LAST.indexOf(a.key) - LAST.indexOf(b.key) || b.minutes - a.minutes);
  const percents = wholePercents(list.map((r) => r.minutes));
  return list.map((row, i) => ({ ...row, percent: percents[i] }));
}

/** Sessions by the day they started on in a time zone, both newest first. */
export function byDay<S extends { startedAt: string }>(sessions: S[], timeZone: string): { date: string; sessions: S[] }[] {
  const days = new Map<string, S[]>();
  for (const session of sessions) {
    const date = localDate(new Date(session.startedAt), timeZone);
    days.set(date, [...(days.get(date) ?? []), session]);
  }
  return [...days].map(([date, list]) => ({ date, sessions: list }));
}

export const minutesOf = (sessions: { minutes: number }[]) => sessions.reduce((sum, s) => sum + s.minutes, 0);
