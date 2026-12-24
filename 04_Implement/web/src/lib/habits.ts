import type { HabitDto, HabitLogDto } from "@/server/dtos/habit";
import { addDays, weekdayOf, weekRange } from "./calendar";

/** Days that a chain shows at most, and those before them that tell where a run came from: a week may be days off. */
export const CHAIN_DAYS = 30;
const RECENT_DAYS = CHAIN_DAYS + 7;

/** What decides whether a day is done (SDD 5.2.4). Days are yyyy-MM-dd in the owner's zone (BR-28). */
export type HabitRule = Pick<HabitDto, "weekdays" | "dailyTarget" | "startDate">;

/** 1 = Monday … 7 = Sunday. */
const isoWeekday = (date: string) => weekdayOf(date) || 7;

/** Whether the habit is meant for this day. */
export function isDue(rule: HabitRule, date: string): boolean {
  return date >= rule.startDate && rule.weekdays.includes(isoWeekday(date));
}

/** The closest day before `date` on one of the habit's weekdays. */
function dueBefore(rule: HabitRule, date: string): string {
  let day = date;
  do day = addDays(day, -1);
  while (!rule.weekdays.includes(isoWeekday(day)));
  return day;
}

/** Days with enough checks (BR-27) from the start date to today, oldest first. `checks` has a count per day. */
export function doneDays(rule: HabitRule, checks: Record<string, number>, today: string): string[] {
  return Object.keys(checks)
    .filter((day) => day >= rule.startDate && day <= today && checks[day] >= rule.dailyTarget)
    .sort();
}

/**
 * Runs of due days that were all done. The weekdays the habit is not meant for neither break nor extend one
 * (BR-29), and the current run waits for today.
 */
export function streaks(rule: HabitRule, done: string[], today: string): { current: number; longest: number } {
  const days = done.filter((day) => isDue(rule, day));
  let run = 0;
  let longest = 0;
  days.forEach((day, i) => {
    run = days[i - 1] === dueBefore(rule, day) ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  const last = days[days.length - 1];
  return { current: last === today || last === dueBefore(rule, today) ? run : 0, longest };
}

/** The done days that a chain needs. */
export function recentDays(done: string[], today: string): string[] {
  const from = addDays(today, 1 - RECENT_DAYS);
  return done.filter((day) => day >= from);
}

/** First day of the current streak; the day after today while there is none. */
export function streakStart(habit: HabitRule & Pick<HabitDto, "currentStreak" | "isDoneToday">, today: string): string {
  if (!habit.currentStreak) return addDays(today, 1);
  let day = habit.isDoneToday && isDue(habit, today) ? today : dueBefore(habit, today);
  for (let i = 1; i < habit.currentStreak; i++) day = dueBefore(habit, day);
  return day;
}

/** "wait" is today while it is still open; "none" is before the start date. */
export type DayState = "none" | "done" | "rest" | "wait" | "miss";

export interface ChainDay {
  date: string;
  state: DayState;
  /** Whether a done day follows on this side: right away, or after days off. */
  before: "done" | "rest" | null;
  after: "done" | "rest" | null;
}

/** The last `count` days of a habit, today last. `done` goes back a week more. */
export function chainDays(rule: HabitRule, done: ReadonlySet<string>, today: string, count: number): ChainDay[] {
  const stateOf = (day: string): DayState => {
    if (day < rule.startDate) return "none";
    if (done.has(day)) return "done";
    if (!isDue(rule, day)) return "rest";
    return day === today ? "wait" : "miss";
  };
  const beside = (day: string, step: 1 | -1) => {
    let next = addDays(day, step);
    if (done.has(next) && next <= today) return "done";
    while (next <= today && stateOf(next) === "rest") next = addDays(next, step);
    return next <= today && stateOf(next) === "done" ? "rest" : null;
  };
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(today, i + 1 - count);
    return { date, state: stateOf(date), before: beside(date, -1), after: beside(date, 1) };
  });
}

/** A part of a chain, counted in days from its left edge: the second day goes from 1 to 2, its middle is 1.5. */
interface ChainPart {
  from: number;
  to: number;
  /** Of the streak that goes on. */
  current: boolean;
}

/** Days that were done one after the other. It is cut off where a done day follows that is not in it. */
export interface ChainBand extends ChainPart {
  cutBefore: boolean;
  cutAfter: boolean;
}

/** What a chain is drawn with: its bands, and the thin lines over the days off, from one done day to the next. */
export function chainParts(days: ChainDay[], since: string): { bands: ChainBand[]; lines: ChainPart[] } {
  const bands: ChainBand[] = [];
  const lines: ChainPart[] = [];
  days.forEach(({ date, state, before, after }, i) => {
    const current = date >= since;
    const line = (from: number, to: number) => {
      const last = lines[lines.length - 1];
      if (last?.to === from && last.current === current) last.to = to;
      else lines.push({ from, to, current });
    };
    if (state === "rest" && before && after) line(i, i + 1);
    if (state !== "done") return;
    if (before === "rest") line(i, i + 0.5);
    if (after === "rest") line(i + 0.5, i + 1);
    const last = bands[bands.length - 1];
    if (last?.to === i && last.current === current) Object.assign(last, { to: i + 1, cutAfter: after === "done" });
    else bands.push({ from: i, to: i + 1, current, cutBefore: before === "done", cutAfter: after === "done" });
  });
  return { bands, lines };
}

/** Due days from the start date to `to`. */
function countDue(rule: HabitRule, to: string): number {
  const days = Math.max(0, (Date.parse(to) - Date.parse(rule.startDate)) / 86_400_000 + 1);
  const rest = Array.from({ length: days % 7 }, (_, i) => addDays(rule.startDate, i));
  return Math.floor(days / 7) * rule.weekdays.length + rest.filter((day) => isDue(rule, day)).length;
}

/** Percent of the due days that were done (OI-12). Today counts once it is done. */
export function completionRate(rule: HabitRule, done: string[], today: string): number {
  const days = done.filter((day) => isDue(rule, day));
  const due = countDue(rule, days[days.length - 1] === today ? today : addDays(today, -1));
  // Rounded down: 100% means that no day was missed.
  return due ? Math.floor((days.length / due) * 100) : 0;
}

/** Done days of the last 4 weeks, this week last. */
export function weeklyDone(done: string[], today: string, weekStart: number): number[] {
  return [3, 2, 1, 0].map((back) => {
    const { from, to } = weekRange(addDays(today, -7 * back), weekStart);
    return done.filter((day) => day >= from && day <= to).length;
  });
}

/** The habit after more or fewer checks today, for the time until the server has answered. */
export function withChecks(habit: HabitDto, delta: number, today: string): HabitDto {
  const todayCount = Math.max(0, habit.todayCount + delta);
  const isDoneToday = todayCount >= habit.dailyTarget;
  const currentStreak = habit.currentStreak + (isDue(habit, today) ? Number(isDoneToday) - Number(habit.isDoneToday) : 0);
  return {
    ...habit,
    todayCount,
    isDoneToday,
    currentStreak,
    longestStreak: Math.max(habit.longestStreak, currentStreak),
    recentDays: [...habit.recentDays.filter((day) => day !== today), ...(isDoneToday ? [today] : [])],
  };
}

/** The same for the days of Habit Details. */
export function withLog(logs: HabitLogDto[], date: string, delta: number): HabitLogDto[] {
  const count = (logs.find((l) => l.date === date)?.count ?? 0) + delta;
  const others = logs.filter((l) => l.date !== date);
  return count > 0 ? [...others, { date, count }] : others;
}
