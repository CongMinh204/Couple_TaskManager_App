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
  /** The session that is shared with the partner, or the invitation to one. */
  together: TogetherDto | null;
  /** The last thing that the partner did in it. */
  news: TogetherNewsDto | null;
  /** Another one as soon as `together` or `news` is another; null if the two have never had one. */
  stamp: string | null;
  /** The server's clock, so that a wrong clock on the device does not shift the countdown. */
  now: string;
}

/** What the two have of each other's session: of the partner's task its name, unless it is private (BR-05). */
type PartnerTask = { task: PartnerSessionDto["task"]; isPrivate: boolean };

/** A session of the two at once, as one of them sees it. Each has a session of their own in it, with their own task. */
export type TogetherDto = {
  id: string;
  type: SessionType;
  /** Of the whole session, also for who came into it later. */
  minutes: number;
} & (
  | { state: "asking"; until: string }
  /** `running`: the partner has begun already. */
  | { state: "asked"; until: string; running: Pick<TimerSessionDto, "minutes" | "endsAt" | "pausedAt"> | null }
  /** `position`: the place in the cycle of who invited. */
  | ({ state: "joined"; pausedBy: "me" | "partner" | null; position: number } & PartnerTask)
  /** `shared`: how many minutes both were in it. */
  | { state: "over"; shared: number; next: { type: Exclude<SessionType, "custom">; minutes: number } }
);

/** ask: also for another task. first: not to wait for the answer. join: also without an invitation. */
export type TogetherAction = "ask" | "first" | "cancel" | "join" | "decline" | "leave" | "next";

export interface TogetherNewsDto {
  /** `missed` and `expired`: an invitation that nobody has answered, for who sent it and for who got it. */
  what: "cancelled" | "declined" | "joined" | "paused" | "resumed" | "left" | "next" | "missed" | "expired";
  at: string;
}

/** What an open app asks for again and again. */
export interface TimerLookDto {
  /** Null while there is nothing new. */
  state: TimerStateDto | null;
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
