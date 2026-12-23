/** SDD 4.3.21–4.3.24. Times are UTC ISO strings. */
export type SessionType = "focus" | "short_break" | "long_break" | "custom";
export type SessionStatus = "running" | "completed" | "stopped";
export type TimerAction = "pause" | "resume" | "stop" | "complete";

export interface TaskRefDto {
  id: string;
  title: string;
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
  /** Also null for the partner when the task is private. */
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

/** Sessions of one day, week or month, newest first. The days are the viewer's. */
export interface SessionGroupDto {
  from: string;
  to: string;
  sessions: TimerSessionDto[];
}

/** Focus History (SC-08). The tiles are the totals of the group with the reference day. */
export interface FocusHistoryDto {
  groups: SessionGroupDto[];
  readOnly: boolean;
}
