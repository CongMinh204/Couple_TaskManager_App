import type { Priority, RepeatType } from "./task";

/** SDD 4.3.21–4.3.24. Times are UTC ISO strings. */
export type SessionType = "focus" | "short_break" | "long_break" | "custom";
export type SessionStatus = "running" | "completed" | "stopped";
export type TimerAction = "pause" | "resume" | "stop" | "complete";

/** What the timer and its history show of a task. */
interface TimedTaskDto {
  id: string;
  title: string;
  priority: Priority;
  /** Occurrences of a series share it; null for a task that does not repeat. */
  seriesId: string | null;
}

export interface TaskRefDto extends TimedTaskDto {
  isDone: boolean;
}

export interface TimerSessionDto {
  id: string;
  type: SessionType;
  /** Planned length; a completed session ran for all of it. */
  minutes: number;
  startedAt: string;
  endsAt: string;
  /** Set while the session is paused. */
  pausedAt: string | null;
  status: SessionStatus;
  task: TaskRefDto | null;
}

/** The Timer tab (SC-07), always of the signed-in user. */
export interface TimerStateDto {
  session: TimerSessionDto | null;
  /** Completed sessions of the last day and a half, newest first: today's list and the place in the cycle. */
  recent: TimerSessionDto[];
  /** The server's clock, so that a wrong clock on the device does not shift the countdown. */
  now: string;
}

export type HistoryPeriod = "day" | "week" | "month";

export interface HistoryTaskDto extends TimedTaskDto {
  /** Null for a task that does not repeat. */
  repeat: RepeatType | null;
}

/** A completed focus session. */
export interface HistorySessionDto {
  id: string;
  type: "focus" | "custom";
  minutes: number;
  startedAt: string;
  endsAt: string;
  task: HistoryTaskDto | null;
  /** The partner's task is private: all that is told about it (BR-05). */
  isPrivate: boolean;
}

/** Focus History (SC-08): one day, week or month. The days are the viewer's. */
export interface FocusHistoryDto {
  from: string;
  to: string;
  /** Newest first. */
  sessions: HistorySessionDto[];
  /** Days with a focus session: the closest one before and after these, and the last of all. */
  previous: string | null;
  next: string | null;
  latest: string | null;
  readOnly: boolean;
}

/** The partner's running or paused focus session (SC-07, partner's view). */
export interface PartnerSessionDto {
  id: string;
  type: "focus" | "custom";
  minutes: number;
  startedAt: string;
  endsAt: string;
  pausedAt: string | null;
  task: { id: string; title: string; priority: Priority } | null;
  isPrivate: boolean;
}

export interface PartnerTimerDto {
  /** Null also when the partner does not share their timer. */
  session: PartnerSessionDto | null;
  /** The server's clock, as in TimerStateDto. */
  now: string;
}
