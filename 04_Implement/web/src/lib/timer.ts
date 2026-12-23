import type {
  HistoryPeriod,
  SessionGroupDto,
  SessionType,
  TaskRefDto,
  TimerAction,
  TimerSessionDto,
  TimerStateDto,
} from "@/server/dtos/timer";
import { addDays, addMonths, monthRange, weekRange } from "./calendar";
import { localDate } from "./task-groups";

/** Focus sessions before a long break (BR-25). */
export const CYCLE = 4;

const pad = (n: number) => String(n).padStart(2, "0");

/** A custom session is focus time too; breaks are not. */
export function isFocus(type: SessionType): boolean {
  return type === "focus" || type === "custom";
}

/** Milliseconds left (BR-24). They stand still while the session is paused. */
export function timeLeft(session: Pick<TimerSessionDto, "endsAt" | "pausedAt">, now: number): number {
  return Math.max(0, Date.parse(session.endsAt) - (session.pausedAt ? Date.parse(session.pausedAt) : now));
}

/** "17:04". A started second still shows, so a session opens at its full length. */
export function countdownText(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** Stopwatch time in two parts, "03:27" and ".45". */
export function stopwatchText(ms: number): [time: string, hundredths: string] {
  const s = Math.floor(ms / 1000);
  return [`${pad(Math.floor(s / 60))}:${pad(s % 60)}`, `.${pad(Math.floor((ms % 1000) / 10))}`];
}

/** Places of the fastest and slowest lap; none while there is nothing to compare. */
export function lapExtremes(laps: number[]): { fastest: number; slowest: number } {
  if (laps.length < 2) return { fastest: -1, slowest: -1 };
  return { fastest: laps.indexOf(Math.min(...laps)), slowest: laps.indexOf(Math.max(...laps)) };
}

/** Sessions that started on a day of the given zone. */
export function startedOn(sessions: TimerSessionDto[], day: string, timeZone: string): TimerSessionDto[] {
  return sessions.filter((s) => localDate(new Date(s.startedAt), timeZone) === day);
}

/** Focus sessions finished since the last long break. `today` is newest first. */
export function focusDone(today: TimerSessionDto[]): number {
  const lastLong = today.findIndex((s) => s.type === "long_break");
  return (lastLong < 0 ? today : today.slice(0, lastLong)).filter((s) => isFocus(s.type)).length;
}

/** The 2 of "Phiên 2/4": the focus session that runs or comes next, or the one a break belongs to. */
export function cyclePosition(type: SessionType, done: number): number {
  return ((isFocus(type) || done === 0 ? done : done - 1) % CYCLE) + 1;
}

/** What follows a finished session (BR-25). `done` counts it, unless it began the day before. */
export function nextType(ended: SessionType, done: number): "focus" | "short_break" | "long_break" {
  if (!isFocus(ended)) return "focus";
  return done > 0 && done % CYCLE === 0 ? "long_break" : "short_break";
}

/** The task of the latest focus session, if there is still something to do on it. */
export function taskToContinue(recent: TimerSessionDto[]): TaskRefDto | null {
  const task = recent.find((s) => isFocus(s.type))?.task;
  return task && !task.isDone ? task : null;
}

export type TimerCommand =
  | { action: "start"; type: SessionType; minutes: number; task: TaskRefDto | null }
  | { action: TimerAction; id: string };

/** The state right after an action, for the time until the server has answered. `now` is the server's clock. */
export function applyCommand<T extends TimerStateDto>(state: T, command: TimerCommand, now: number): T {
  const iso = (ms: number) => new Date(ms).toISOString();
  if (command.action === "start") {
    const { type, minutes, task } = command;
    const endsAt = iso(now + minutes * 60_000);
    return { ...state, session: { id: "", type, minutes, startedAt: iso(now), endsAt, pausedAt: null, status: "running", task } };
  }
  const { session } = state;
  if (session?.id !== command.id) return state;
  switch (command.action) {
    case "pause":
      return { ...state, session: { ...session, pausedAt: iso(now) } };
    case "resume":
      return { ...state, session: { ...session, endsAt: iso(now + timeLeft(session, now)), pausedAt: null } };
    case "stop":
      return { ...state, session: null };
    case "complete":
      return { ...state, session: null, recent: [{ ...session, status: "completed" }, ...state.recent] };
  }
}

/** Focus time and number of focus sessions. */
export function focusTotals(sessions: TimerSessionDto[]): { minutes: number; count: number } {
  const focus = sessions.filter((s) => isFocus(s.type));
  return { minutes: focus.reduce((sum, s) => sum + s.minutes, 0), count: focus.length };
}

/** "0g 50p" */
export function hoursMinutes(minutes: number): string {
  return `${Math.floor(minutes / 60)}g ${minutes % 60}p`;
}

/** The day, week or month that contains `date`, or the one `back` periods before it. */
export function periodRange(period: HistoryPeriod, date: string, weekStart: number, back = 0): { from: string; to: string } {
  if (period === "week") return weekRange(addDays(date, -7 * back), weekStart);
  if (period === "month") return monthRange(addMonths(date, -back));
  const day = addDays(date, -back);
  return { from: day, to: day };
}

/** Sessions (newest first) by day, week or month of the given zone. */
export function groupSessions(
  sessions: TimerSessionDto[],
  period: HistoryPeriod,
  weekStart: number,
  timeZone: string,
): SessionGroupDto[] {
  const groups: SessionGroupDto[] = [];
  for (const session of sessions) {
    const day = localDate(new Date(session.startedAt), timeZone);
    const last = groups[groups.length - 1];
    if (last && last.from <= day) last.sessions.push(session);
    else groups.push({ ...periodRange(period, day, weekStart), sessions: [session] });
  }
  return groups;
}
