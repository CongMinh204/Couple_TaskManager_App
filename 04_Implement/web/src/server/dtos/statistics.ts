import type { LabelDto, Priority } from "./task";

/** The last 7 days, 30 days or 12 months, up to today (BR-33). */
export type StatPeriod = "7d" | "month" | "year";

/** The days someone picked, both included. */
export type DayRange = { from: string; to: string };

/** What the numbers are about. */
export type StatSpan = { period: StatPeriod } | DayRange;

/** How much time one bar of the charts stands for. */
export type BarUnit = "day" | "week" | "month";

/** What was done under one label. */
export interface LabelAmountDto {
  /** The id of the label, or one of the two of `lib/statistics.ts`: private, and without a label. */
  key: string;
  completed: number;
  focusMinutes: number;
}

/** One bar of the charts. The first and the last one can be only a part of their week or month. */
export interface BarDto extends DayRange {
  completed: number;
  onTime: number;
  focusMinutes: number;
  sessions: number;
  /** Only those with something. */
  labels: LabelAmountDto[];
}

export interface LabelStatDto extends LabelAmountDto {
  /** Null for what has no label, and for what is private. */
  label: LabelDto | null;
}

/** SDD 4.3.31: one person's numbers (SC-12). The days are those of their own time zone. */
export interface StatisticsDto extends DayRange {
  unit: BarUnit;
  completed: number;
  /** Against the period before. */
  completedChange: number;
  /** Tasks completed on time, and how much of all that is: null while no task is completed. */
  onTime: number;
  onTimeRate: number | null;
  focusMinutes: number;
  focusChange: number;
  /** The owner's own day, also where two people are compared. */
  today: string;
  /** Days in a row with a completed task, and which of the last weeks had one, oldest first (BR-32). */
  dayStreak: number;
  recentDays: string[];
  /** Oldest first, with the empty ones. */
  bars: BarDto[];
  /** In the order the labels were made, so that the look of one does not depend on the numbers. */
  byLabel: LabelStatDto[];
}

/** SDD 4.3.32: both people, over the same days. */
export interface CompareDto {
  me: StatisticsDto;
  partner: StatisticsDto;
}

/** A completed task behind a label of the charts. */
export interface LabelTaskDto {
  id: string;
  title: string;
  priority: Priority;
  label: LabelDto | null;
  completedAt: string;
  /** 0 when it was on time. */
  daysLate: number;
  /** All the focus time on it, also of other days. */
  focusMinutes: number;
}

/** Focus time behind a label of the charts: on one task, or on all occurrences of one that repeats. */
export interface LabelFocusDto {
  /** That of the latest session; null for the time without a task. */
  task: { id: string; title: string; priority: Priority; isDone: boolean; seriesId: string | null; label: LabelDto | null } | null;
  minutes: number;
  sessions: number;
  /** With a session. */
  days: number;
}
