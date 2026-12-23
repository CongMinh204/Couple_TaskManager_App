/** SDD 4.3.7–4.3.13. Times are UTC ISO strings; dates are yyyy-MM-dd in the owner's zone. */
export type Priority = "high" | "medium" | "low";
export type TaskStatus = "todo" | "done";
export type RepeatType = "daily" | "weekly" | "monthly";
export type DeleteScope = "this" | "series";

export interface LabelDto {
  id: string;
  name: string;
  color: string;
}

/** A label in Settings, with the number of the owner's tasks that have it. */
export interface CountedLabelDto extends LabelDto {
  taskCount: number;
}

export interface SubtaskDto {
  id: string;
  title: string;
  isDone: boolean;
  position: number;
}

/** Repeat type and optional end (BR-13). */
export interface RecurrenceRule {
  type: RepeatType;
  endDate: string | null;
  count: number | null;
}

export interface TaskDto {
  id: string;
  ownerId: string;
  title: string;
  notes: string | null;
  dueDate: string;
  isAllDay: boolean;
  startAt: string | null;
  endAt: string | null;
  leadMinutes: number | null;
  priority: Priority;
  status: TaskStatus;
  isPrivate: boolean;
  isOnTime: boolean | null;
  completedAt: string | null;
  label: LabelDto | null;
  seriesId: string | null;
  /** Rule of the series, shown on Task Details (SC-04 field 3). */
  recurrence: RecurrenceRule | null;
  subtasks: SubtaskDto[];
  focusSeconds: number;
  ownerTimeZone: string;
}

export interface TaskGroupsDto {
  overdue: TaskDto[];
  today: TaskDto[];
  upcoming: TaskDto[];
  progress: { done: number; total: number };
  readOnly: boolean;
  /** "Today" in the owner's zone (BR-11). */
  todayDate: string;
}

/** Tasks around a date range for the Calendar (UC-15, UC-16). The client assigns days in its own zone. */
export interface CalendarDto {
  tasks: TaskDto[];
  readOnly: boolean;
}

export interface CompleteTaskResultDto {
  task: TaskDto;
  nextOccurrence: TaskDto | null;
}
