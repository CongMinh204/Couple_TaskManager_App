import type { LabelDto } from "./task";

/** The last 7 days, 30 days or 12 months, up to today (BR-33). */
export type StatPeriod = "7d" | "month" | "year";

/** One bar of the charts: a day, or a month of the year, which is named by its first day. */
export interface BarDto {
  date: string;
  completed: number;
  focusMinutes: number;
}

/** What was done under one label. */
export interface LabelStatDto {
  /** Null for what has no label, and for what is private. */
  label: LabelDto | null;
  /** Focus time on the partner's private tasks: all that is told about them (BR-05). */
  isPrivate: boolean;
  completed: number;
  focusMinutes: number;
}

/** SDD 4.3.31: one person's numbers (SC-12). The days are those of their own time zone. */
export interface StatisticsDto {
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
  byLabel: LabelStatDto[];
}

/** SDD 4.3.32: both people, over the same days. */
export interface CompareDto {
  me: StatisticsDto;
  partner: StatisticsDto;
}
