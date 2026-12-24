import type { LabelStatDto, StatisticsDto, StatPeriod } from "@/server/dtos/statistics";
import type { LabelDto } from "@/server/dtos/task";
import { addDays, addMonths, monthRange } from "./calendar";
import { startOfDay } from "./dates";
import { NO_TASK, PRIVATE, wholePercents } from "./focus-history";

/** Days of a period; a year goes by months. */
const DAYS = { "7d": 7, month: 30 } as const;

/** The days of a period up to `today`, or the first days of its 12 months. Oldest first. */
export function barDates(period: StatPeriod, today: string): string[] {
  if (period === "year") return Array.from({ length: 12 }, (_, i) => addMonths(monthRange(today).from, i - 11));
  return Array.from({ length: DAYS[period] }, (_, i) => addDays(today, i + 1 - DAYS[period]));
}

/** First and last day to compare a period with. The current month is not over, so a year ends on the same day. */
export function previousRange(period: StatPeriod, today: string): { from: string; to: string } {
  const [from] = barDates(period, today);
  if (period === "year") return { from: addMonths(from, -12), to: addMonths(today, -12) };
  return { from: addDays(from, -DAYS[period]), to: addDays(from, -1) };
}

/** BR-32: days in a row with a completed task, back from today, or from yesterday while today has none. */
export function dayStreak(days: ReadonlySet<string>, today: string): number {
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  for (; days.has(day); day = addDays(day, -1)) streak++;
  return streak;
}

/** 100% only when every task was on time. */
export function onTimeRate(onTime: number, completed: number): number | null {
  if (!completed) return null;
  return onTime === completed ? 100 : Math.min(99, Math.round((100 * onTime) / completed));
}

export interface DoneTask {
  completedAt: string;
  isOnTime: boolean;
  label: LabelDto | null;
}

export interface FocusTime {
  startedAt: string;
  minutes: number;
  label: LabelDto | null;
  isPrivate: boolean;
}

/** The numbers of a period. The days begin at midnight in `timeZone`; nothing may be older than the first of them. */
export function summarize(
  dates: string[],
  timeZone: string,
  tasks: DoneTask[],
  sessions: FocusTime[],
): Pick<StatisticsDto, "completed" | "onTime" | "onTimeRate" | "focusMinutes" | "bars" | "byLabel"> {
  const bars = dates.map((date) => ({ date, completed: 0, focusMinutes: 0 }));
  const starts = dates.map((date) => startOfDay(date, timeZone).getTime());
  const barAt = (time: string) => bars[starts.findLastIndex((start) => start <= Date.parse(time))];
  const labels = new Map<string, LabelStatDto>();
  const rowOf = (label: LabelDto | null, isPrivate: boolean) => {
    const key = label?.id ?? (isPrivate ? PRIVATE : NO_TASK);
    const row = labels.get(key) ?? { label, isPrivate, completed: 0, focusMinutes: 0 };
    labels.set(key, row);
    return row;
  };
  for (const { completedAt, label } of tasks) {
    barAt(completedAt).completed++;
    rowOf(label, false).completed++;
  }
  for (const { startedAt, minutes, label, isPrivate } of sessions) {
    barAt(startedAt).focusMinutes += minutes;
    rowOf(label, isPrivate).focusMinutes += minutes;
  }
  const onTime = tasks.filter((t) => t.isOnTime).length;
  return {
    completed: tasks.length,
    onTime,
    onTimeRate: onTimeRate(onTime, tasks.length),
    focusMinutes: sessions.reduce((sum, s) => sum + s.minutes, 0),
    bars,
    byLabel: [...labels.values()],
  };
}

export type Measure = "completed" | "focusMinutes";

export interface LabelShare {
  label: LabelDto | null;
  isPrivate: boolean;
  /** Tasks, or minutes. */
  amount: number;
  /** A whole number; the rows make 100 together. */
  percent: number;
}

/** "Theo nhãn": the largest share first, what has no name last. */
export function labelShares(byLabel: LabelStatDto[], measure: Measure): LabelShare[] {
  const place = (row: LabelStatDto) => (row.label ? 0 : row.isPrivate ? 1 : 2);
  const rows = byLabel.filter((row) => row[measure] > 0).sort((a, b) => place(a) - place(b) || b[measure] - a[measure]);
  const percents = wholePercents(rows.map((row) => row[measure]));
  return rows.map((row, i) => ({ label: row.label, isPrivate: row.isPrivate, amount: row[measure], percent: percents[i] }));
}
