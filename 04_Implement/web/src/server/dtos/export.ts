import type { HabitDto, HabitLogDto } from "./habit";
import type { SettingsDto } from "./session";
import type { LabelDto, TaskDto } from "./task";
import type { TimerSessionDto } from "./timer";

/** SDD 4.3.35: everything the caller owns, private tasks included (BR-37). */
export interface ExportDataDto {
  exportedAt: string;
  tasks: TaskDto[];
  labels: LabelDto[];
  timerSessions: TimerSessionDto[];
  habits: Omit<HabitDto, "recentDays">[];
  habitLogs: ({ habitId: string } & HabitLogDto)[];
  settings: Omit<SettingsDto, "isReminded">;
}
