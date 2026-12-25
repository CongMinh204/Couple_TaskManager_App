import type {
  BarDto,
  BarUnit,
  DayRange,
  LabelAmountDto,
  LabelStatDto,
  StatisticsDto,
  StatPeriod,
  StatSpan,
} from "@/server/dtos/statistics";
import type { LabelDto } from "@/server/dtos/task";
import { addDays, addMonths, monthRange, weekRange } from "./calendar";
import { startOfDay } from "./dates";
import { PRIVATE } from "./focus-history";

/** Days of a period; a year goes by months. */
const DAYS = { "7d": 7, month: 30 } as const;

/** Days that someone picked: a bar is a day, a week for more than so many of them, a month for even more. */
const MOST_DAYS = 31;
const MOST_DAYS_BY_WEEK = 182;
export const MOST_YEARS = 3;

const DAY_MS = 86_400_000;

/** How many days there are from one to the other, both counted. */
export const daysIn = ({ from, to }: DayRange) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

/** Days in the right order, and not more than `MOST_YEARS`. */
export const fitsRange = ({ from, to }: DayRange) => from <= to && from > addMonths(to, -12 * MOST_YEARS);

/**
 * The days after a press on a whole month or year, which ends today at the latest. It takes the place of the range, or
 * only moves the last day while that one is being picked.
 */
export function takeWhole(range: DayRange, whole: DayRange, picking: keyof DayRange, today: string): DayRange {
  const to = whole.to < today ? whole.to : today;
  return { from: picking === "to" && range.from <= to ? range.from : whole.from, to };
}

/** What a bar stands for when someone picks the days. */
export function unitOf(range: DayRange): BarUnit {
  const days = daysIn(range);
  return days <= MOST_DAYS ? "day" : days <= MOST_DAYS_BY_WEEK ? "week" : "month";
}

const endOf: Record<BarUnit, (date: string, weekStart: number) => string> = {
  day: (date) => date,
  week: (date, weekStart) => weekRange(date, weekStart).to,
  month: (date) => monthRange(date).to,
};

function periodRange(period: StatPeriod, today: string): DayRange {
  const from = period === "year" ? addMonths(monthRange(today).from, -11) : addDays(today, 1 - DAYS[period]);
  return { from, to: today };
}

export interface BarRanges extends DayRange {
  unit: BarUnit;
  /** The days of each bar, oldest first. */
  ranges: DayRange[];
}

/** The bars of a span. Whole weeks begin on `weekStart`, and whole months on the 1st. */
export function barRanges(span: StatSpan, today: string, weekStart: number): BarRanges {
  const { from, to } = "period" in span ? periodRange(span.period, today) : span;
  const unit = "period" in span ? (span.period === "year" ? "month" : "day") : unitOf(span);
  const ranges: DayRange[] = [];
  for (let day = from; day <= to; day = addDays(ranges[ranges.length - 1].to, 1)) {
    const end = endOf[unit](day, weekStart);
    ranges.push({ from: day, to: end < to ? end : to });
  }
  return { from, to, unit, ranges };
}

/** The days to compare with: as many right before. The current month is not over, so a year ends on the same day. */
export function previousRange(span: StatSpan, today: string): DayRange {
  const range = "period" in span ? periodRange(span.period, today) : span;
  if ("period" in span && span.period === "year") return { from: addMonths(range.from, -12), to: addMonths(range.to, -12) };
  return { from: addDays(range.from, -daysIn(range)), to: addDays(range.from, -1) };
}

/** BR-32: days in a row with a completed task, back from today, or from yesterday while today has none. */
export function dayStreak(days: ReadonlySet<string>, today: string): number {
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  for (; days.has(day); day = addDays(day, -1)) streak++;
  return streak;
}

/** 100% only when every task was on time. */
export function onTimeRate(onTime: number, completed: number): number | null {
  if (!completed) return null;
  return onTime === completed ? 100 : Math.min(99, Math.round((100 * onTime) / completed));
}

/** The key of what has no label; that of the focus time on the partner's private tasks is `PRIVATE` (BR-05). */
export const NO_LABEL = "none";

export type Measure = "completed" | "focusMinutes";

export interface DoneTask {
  completedAt: string;
  isOnTime: boolean;
  labelId: string | null;
}

export interface FocusTime {
  startedAt: string;
  minutes: number;
  labelId: string | null;
  isPrivate: boolean;
}

/**
 * The numbers of some bars. `labels` are all of the owner, the first one made first. The days begin at midnight in
 * `timeZone`; nothing may be older than the first of them.
 */
export function summarize(
  ranges: DayRange[],
  timeZone: string,
  labels: LabelDto[],
  tasks: DoneTask[],
  sessions: FocusTime[],
): Pick<StatisticsDto, "completed" | "onTime" | "onTimeRate" | "focusMinutes" | "bars" | "byLabel"> {
  const bars = ranges.map((range): BarDto => ({ ...range, completed: 0, onTime: 0, focusMinutes: 0, sessions: 0, labels: [] }));
  const starts = ranges.map(({ from }) => startOfDay(from, timeZone).getTime());
  const barAt = (time: string) => bars[starts.findLastIndex((start) => start <= Date.parse(time))];

  const rows = new Map<string, LabelStatDto>();
  for (const label of labels) rows.set(label.id, { key: label.id, label, completed: 0, focusMinutes: 0 });
  for (const key of [PRIVATE, NO_LABEL]) rows.set(key, { key, label: null, completed: 0, focusMinutes: 0 });

  const add = (bar: BarDto, labelId: string | null, isPrivate: boolean, measure: Measure, amount: number) => {
    const row = rows.get(labelId ?? (isPrivate ? PRIVATE : NO_LABEL)) ?? rows.get(NO_LABEL)!;
    let part = bar.labels.find(({ key }) => key === row.key);
    if (!part) bar.labels.push((part = { key: row.key, completed: 0, focusMinutes: 0 }));
    for (const sum of [bar, part, row]) sum[measure] += amount;
  };
  for (const { completedAt, isOnTime, labelId } of tasks) {
    const bar = barAt(completedAt);
    add(bar, labelId, false, "completed", 1);
    if (isOnTime) bar.onTime++;
  }
  for (const { startedAt, minutes, labelId, isPrivate } of sessions) {
    const bar = barAt(startedAt);
    add(bar, labelId, isPrivate, "focusMinutes", minutes);
    bar.sessions++;
  }
  const onTime = tasks.filter((t) => t.isOnTime).length;
  return {
    completed: tasks.length,
    onTime,
    onTimeRate: onTimeRate(onTime, tasks.length),
    focusMinutes: sessions.reduce((sum, s) => sum + s.minutes, 0),
    bars,
    byLabel: [...rows.values()].filter((row) => row.completed || row.focusMinutes),
  };
}

/** What one colour of the columns stands for. */
export interface LabelPart {
  key: string;
  /** One label, or those with the least together. Empty for what is private and for what has no label. */
  labels: LabelDto[];
  /** Which one of the labels with its colour it is: 0 for the first. */
  shade: number;
}

/** So many labels have a part of their own; of more, the smallest share one. */
const MOST_LABELS = 7;
export const OTHERS = "others";

/** The parts of the columns from the bottom up: the label with the most in the whole span first, what has no name last. */
export function labelParts(byLabel: LabelStatDto[], measure: Measure): LabelPart[] {
  const used = byLabel.filter((row) => row[measure] > 0);
  const named = used
    .flatMap(({ label, [measure]: amount }) => (label ? [{ label, amount }] : []))
    .sort((a, b) => b.amount - a.amount)
    .map(({ label }) => label);
  const own = named.length > MOST_LABELS ? named.slice(0, MOST_LABELS - 1) : named;
  const others = named.slice(own.length);
  // Of both measures, so that a label looks the same in both charts.
  const alike = (label: LabelDto) => byLabel.filter((row) => row.label?.color === label.color);
  return [
    ...own.map((label) => ({ key: label.id, labels: [label], shade: alike(label).findIndex((row) => row.key === label.id) })),
    ...(others.length ? [{ key: OTHERS, labels: others, shade: 0 }] : []),
    ...[PRIVATE, NO_LABEL].filter((key) => used.some((row) => row.key === key)).map((key) => ({ key, labels: [], shade: 0 })),
  ];
}

export interface LabelShare {
  part: LabelPart;
  /** Those of the part that have something here. */
  labels: LabelDto[];
  /** Tasks, or minutes. */
  amount: number;
  percent: number;
}

/** Whole numbers: equal parts say the same, and none of several says 0% or 100%. They need not make 100 together. */
export function percentsOf(amounts: number[]): number[] {
  const sum = amounts.reduce((a, b) => a + b, 0);
  return amounts.map((amount) => (amounts.length === 1 ? 100 : Math.min(99, Math.max(1, Math.round((100 * amount) / sum)))));
}

/** What the parts have in the whole span (`byLabel`) or in one bar (`labels`), in the order of the column. */
export function labelShares(parts: LabelPart[], rows: LabelAmountDto[], measure: Measure): LabelShare[] {
  const amountOf = (key: string) => rows.find((row) => row.key === key)?.[measure] ?? 0;
  const shares = parts
    .map((part) => ({
      part,
      labels: part.labels.filter((label) => amountOf(label.id)),
      amount: part.labels.length ? part.labels.reduce((sum, label) => sum + amountOf(label.id), 0) : amountOf(part.key),
    }))
    .filter((share) => share.amount > 0);
  const percents = percentsOf(shares.map((share) => share.amount));
  return shares.map((share, i) => ({ ...share, percent: percents[i] }));
}

/** The shares as a list: the largest first, but those that stand for several labels or for none stay last. */
export function largestFirst(shares: LabelShare[]): LabelShare[] {
  const isLabel = ({ part }: LabelShare) => part.labels.length > 0 && part.key !== OTHERS;
  return [...shares.filter(isLabel).sort((a, b) => b.amount - a.amount), ...shares.filter((share) => !isLabel(share))];
}
