import type { TaskDto } from "@/server/dtos/task";
import { localDate } from "./task-groups";

/** Calendar maths on yyyy-MM-dd strings (SRS 2.4, SC-06). Week start: 1 = Thứ Hai … 7 = Chủ Nhật. */

const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

function parse(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return { y, m, d };
}

/** 0 = Chủ Nhật … 6 = Thứ Bảy. */
export function weekdayOf(date: string): number {
  const { y, m, d } = parse(date);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, n: number): string {
  const { y, m, d } = parse(date);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return fmt(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Same day of another month; day 31 falls on the last day of a shorter month (as BR-14). */
export function addMonths(date: string, n: number): string {
  const { y, m, d } = parse(date);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  const year = t.getUTCFullYear();
  const month = t.getUTCMonth() + 1;
  return fmt(year, month, Math.min(d, daysInMonth(year, month)));
}

export function monthRange(date: string): { from: string; to: string } {
  const { y, m } = parse(date);
  return { from: fmt(y, m, 1), to: fmt(y, m, daysInMonth(y, m)) };
}

export function yearRange(date: string): { from: string; to: string } {
  const { y } = parse(date);
  return { from: fmt(y, 1, 1), to: fmt(y, 12, 31) };
}

const twelve = <T>(each: (i: number) => T): T[] => Array.from({ length: 12 }, (_, i) => each(i));

/** The twelve months of the year of `date`. */
export function yearMonths(date: string): { from: string; to: string }[] {
  const { y } = parse(date);
  return twelve((i) => monthRange(fmt(y, i + 1, 1)));
}

/** Twelve years with that of `date` among them. They go on in twelves, back from the year of `last`. */
export function twelveYears(date: string, last: string): { from: string; to: string }[] {
  const latest = parse(last).y;
  const end = latest - 12 * Math.floor((latest - parse(date).y) / 12);
  return twelve((i) => yearRange(fmt(end - 11 + i, 1, 1)));
}

/** The seven days containing `date`, starting on the user's first day of the week. */
export function weekRange(date: string, weekStart: number): { from: string; to: string } {
  const startDay = weekStart % 7; // 7 (Sunday) -> 0
  const back = (weekdayOf(date) - startDay + 7) % 7;
  const from = addDays(date, -back);
  return { from, to: addDays(from, 6) };
}

/** Empty cells before the 1st, then every day of the month. */
export function monthCells(date: string, weekStart: number): (string | null)[] {
  const { from, to } = monthRange(date);
  const lead = (weekdayOf(from) - (weekStart % 7) + 7) % 7;
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = from; d <= to; d = addDays(d, 1)) cells.push(d);
  return cells;
}

function daysFrom(from: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(from, i));
}

export function weekDays(date: string, weekStart: number): string[] {
  return daysFrom(weekRange(date, weekStart).from, 7);
}

/** Yesterday, the day and tomorrow (phone view "3 ngày"). */
export function threeDays(date: string): string[] {
  return daysFrom(addDays(date, -1), 3);
}

/** The whole weeks that cover a month, with the days of the months around it. */
export function monthWeeks(date: string, weekStart: number): string[] {
  const { from, to } = monthRange(date);
  const days = weekDays(from, weekStart);
  while (days[days.length - 1] < to) days.push(...daysFrom(addDays(days[days.length - 1], 1), 7));
  return days;
}

/** Six whole weeks around a month: a picker that keeps its height from month to month. */
export function sixWeeks(date: string, weekStart: number): string[] {
  return daysFrom(weekRange(monthRange(date).from, weekStart).from, 42);
}

const SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

/** "T7" */
export function weekdayLabel(date: string): string {
  return SHORT[weekdayOf(date)];
}

export function weekdayHeaders(weekStart: number): string[] {
  return Array.from({ length: 7 }, (_, i) => SHORT[((weekStart % 7) + i) % 7]);
}

/** "Tháng 12, 2026" */
export function monthTitle(date: string): string {
  const { y, m } = parse(date);
  return `Tháng ${m}, ${y}`;
}

/** "7 – 13 tháng 12, 2026"; "30 tháng 11 – 6 tháng 12, 2026" when the days run into the next month. */
export function rangeTitle(from: string, to: string): string {
  const a = parse(from);
  const b = parse(to);
  return `${a.d}${a.m === b.m ? "" : ` tháng ${a.m}`} – ${b.d} tháng ${b.m}, ${b.y}`;
}

/**
 * The day a task appears on, in the viewer's zone: an all-day task keeps its due day, a timed one
 * goes by its start instant (partner view, UC-15 2a).
 */
export function taskDay(task: TaskDto, viewerTimeZone: string): string {
  if (task.isAllDay || !task.startAt) return task.dueDate;
  return localDate(new Date(task.startAt), viewerTimeZone);
}

function byTime(a: TaskDto, b: TaskDto): number {
  if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
  return (a.startAt ?? "").localeCompare(b.startAt ?? "") || a.title.localeCompare(b.title, "vi");
}

/** Tasks per day inside [from, to], all-day first then by start time. */
export function bucketByDay(
  tasks: TaskDto[],
  viewerTimeZone: string,
  from: string,
  to: string,
): Record<string, TaskDto[]> {
  const days: Record<string, TaskDto[]> = {};
  for (const task of tasks) {
    const day = taskDay(task, viewerTimeZone);
    if (day < from || day > to) continue;
    (days[day] ??= []).push(task);
  }
  for (const list of Object.values(days)) list.sort(byTime);
  return days;
}

/** Minutes since local midnight of an instant in a zone. */
export function minuteOfDay(iso: string | Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).formatToParts(
    new Date(iso),
  );
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return get("hour") * 60 + get("minute");
}

export interface HourBlock {
  task: TaskDto;
  startMin: number;
  endMin: number;
  /** Column among overlapping tasks, and how many columns that group has. */
  lane: number;
  lanes: number;
}

const MIN_BLOCK = 30;

/**
 * SC-06 field 7: timed tasks of one day by start and end in the viewer's zone. A task that
 * crosses midnight is cut at the day's edges; overlapping tasks share the width.
 */
export function dayBlocks(tasks: TaskDto[], date: string, viewerTimeZone: string, least = MIN_BLOCK): HourBlock[] {
  const items = tasks
    .filter((t) => !t.isAllDay && t.startAt)
    .map((task) => {
      const startMin = localDate(new Date(task.startAt!), viewerTimeZone) < date ? 0 : minuteOfDay(task.startAt!, viewerTimeZone);
      let endMin = startMin + least;
      if (task.endAt) {
        const endDay = localDate(new Date(task.endAt), viewerTimeZone);
        endMin = endDay > date ? 1440 : minuteOfDay(task.endAt, viewerTimeZone);
      }
      return { task, startMin, endMin: Math.min(1440, Math.max(endMin, startMin + least)) };
    })
    .sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

  const blocks: HourBlock[] = [];
  let group: HourBlock[] = [];
  let groupEnd = -1;
  const close = () => {
    const lanes = group.reduce((n, b) => Math.max(n, b.lane + 1), 1);
    for (const b of group) b.lanes = lanes;
    blocks.push(...group);
    group = [];
  };
  const laneEnds: number[] = [];
  for (const it of items) {
    if (it.startMin >= groupEnd) {
      close();
      laneEnds.length = 0;
      groupEnd = -1;
    }
    let lane = laneEnds.findIndex((end) => end <= it.startMin);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = it.endMin;
    groupEnd = Math.max(groupEnd, it.endMin);
    group.push({ ...it, lane, lanes: 1 });
  }
  close();
  return blocks;
}

/** First and last hour line to draw: the usual hours, widened to the earliest and latest task. */
export function hourRange(blocks: HourBlock[], from: number, to: number): { fromHour: number; toHour: number } {
  return {
    fromHour: Math.min(from, ...blocks.map((b) => Math.floor(b.startMin / 60))),
    toHour: Math.max(to, ...blocks.map((b) => Math.ceil(b.endMin / 60))),
  };
}
