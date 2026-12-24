import type { HabitColor, HabitIcon } from "@/shared/habit-schema";

/** SDD 4.3.25–4.3.29. All days are yyyy-MM-dd in the owner's time zone (BR-28). */
export interface HabitDto {
  id: string;
  name: string;
  icon: HabitIcon;
  color: HabitColor;
  /** Days it applies to: 1 = Monday … 7 = Sunday. */
  weekdays: number[];
  dailyTarget: number;
  unit: string | null;
  /** HH:mm in the owner's zone. */
  reminderTime: string | null;
  startDate: string;
  isArchived: boolean;
  todayCount: number;
  /** The target is reached or passed (BR-27). */
  isDoneToday: boolean;
  currentStreak: number;
  longestStreak: number;
  /** Done days of the last weeks, oldest first: what the chain of days shows. */
  recentDays: string[];
}

/** The Habits tab (SC-09): active and archived ones, in the order they were added. */
export interface HabitListDto {
  habits: HabitDto[];
  today: string;
  readOnly: boolean;
}

export interface HabitLogDto {
  date: string;
  count: number;
}

/** Habit Details (SC-11). */
export interface HabitDetailDto {
  habit: HabitDto;
  /** Percent of the days it applied to that were done. */
  completionRate: number;
  /** Days of the month shown that have checks, and those right before and after it: done days are joined. */
  monthLogs: HabitLogDto[];
  /** Done days of the last 4 weeks; this week is the last one. */
  weeklyChart: number[];
  today: string;
  readOnly: boolean;
}
