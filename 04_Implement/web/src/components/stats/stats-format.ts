import { dayMonth, focusLabel, longDate, shortDate } from "@/components/tasks/task-format";
import type { Who } from "@/hooks/use-statistics";
import { monthRange, monthTitle, weekdayLabel } from "@/lib/calendar";
import { PRIVATE } from "@/lib/focus-history";
import { daysIn, OTHERS, type LabelShare, type Measure } from "@/lib/statistics";
import { hoursMinutes } from "@/lib/timer";
import type { BarDto, BarUnit, DayRange, StatisticsDto, StatPeriod, StatSpan } from "@/server/dtos/statistics";

export const PERIODS: { value: StatPeriod; label: string }[] = [
  { value: "7d", label: "7 ngày" },
  { value: "month", label: "Tháng" },
  { value: "year", label: "Năm" },
];

/** What the numbers are compared with, what they are of, and the same over the labels. */
const WORDS: Record<StatPeriod, { before: string; past: string; all: string }> = {
  "7d": { before: "7 ngày trước", past: "7 ngày qua", all: "cả 7 ngày" },
  month: { before: "30 ngày trước", past: "30 ngày qua", all: "cả 30 ngày" },
  year: { before: "năm trước", past: "12 tháng qua", all: "cả 12 tháng" },
};

const yearOf = (date: string) => date.slice(0, 4);
const shortYear = (date: string) => `${dayMonth(date)}/${date.slice(2, 4)}`;

/** The first and the last day: "1/12" and "12/12", with the years when one of them is not in the year of `today`. */
function endsText({ from, to }: DayRange, today: string): string[] {
  const say = [from, to].every((day) => yearOf(day) === yearOf(today)) ? dayMonth : shortYear;
  return from === to ? [say(from)] : [say(from), say(to)];
}

/** "1/12 – 12/12" */
export const rangeText = (range: DayRange, today: string) => endsText(range, today).join(" – ");

function beforeText(span: StatSpan): string {
  if ("period" in span) return WORDS[span.period].before;
  const days = daysIn(span);
  return days === 1 ? "ngày trước đó" : `${days} ngày trước`;
}

/** "7 ngày qua", "1/12 – 12/12" */
export const spanText = (span: StatSpan, today: string) => ("period" in span ? WORDS[span.period].past : rangeText(span, today));

/** "cả 7 ngày"; four digits leave no room for the first word. */
export function wholeText(span: StatSpan): string {
  if ("period" in span) return WORDS[span.period].all;
  const days = daysIn(span);
  return days === 1 ? "cả ngày" : days > 999 ? `${days} ngày` : `cả ${days} ngày`;
}

const HOURS_100 = 6000;
const HOURS_10 = 600;

/** "45p", "1g 15p", and only the hours from `whole` minutes on. */
const shortTime = (minutes: number, whole: number) =>
  minutes < 60 ? `${minutes}p` : minutes < whole ? hoursMinutes(minutes) : `${Math.round(minutes / 60)}g`;

/** The two cards: what they are called, an amount on the screen, and the same for those who hear it. */
export const MEASURES: Record<Measure, { title: string; empty: string; say: (n: number) => string; spoken: (n: number) => string }> = {
  completed: {
    title: "Việc hoàn thành",
    empty: "Chưa có việc nào hoàn thành",
    say: (n) => `${n} việc`,
    spoken: (n) => `${n} việc`,
  },
  focusMinutes: {
    title: "Tập trung",
    empty: "Chưa có phiên tập trung nào",
    say: (n) => shortTime(n, HOURS_100),
    spoken: (n) => focusLabel(60 * n),
  },
};

/** "Chưa có việc nào hoàn thành trong 7 ngày qua" */
export function emptyText(measure: Measure, span: StatSpan, today: string): string {
  const { empty } = MEASURES[measure];
  if ("period" in span) return `${empty} trong ${WORDS[span.period].past}`;
  const [from, to] = endsText(span, today);
  return to ? `${empty} từ ${from} đến ${to}` : `${empty} trong ngày ${from}`;
}

/** "+6 so với 7 ngày trước"; nothing while there is nothing in both. */
function changeText(now: number, change: number, say: (n: number) => string, span: StatSpan): string | null {
  const before = beforeText(span);
  if (!change) return now ? `Bằng ${before}` : null;
  return `${change > 0 ? "+" : "−"}${say(Math.abs(change))} so với ${before}`;
}

export interface Fact {
  label: string;
  value: string;
  more: string | null;
}

/** The two numbers over a chart: how much, and how well (on time) or how much on a day. `brief`: no minutes from 10 hours on. */
export function factsOf(stats: StatisticsDto, measure: Measure, span: StatSpan, brief = false): Fact[] {
  if (measure === "completed") {
    const { completed, completedChange, onTime, onTimeRate } = stats;
    return [
      { label: "Việc hoàn thành", value: String(completed), more: changeText(completed, completedChange, String, span) },
      { label: "Đúng hạn", value: onTimeRate === null ? "–" : `${onTimeRate}%`, more: completed ? `${onTime}/${completed} việc` : null },
    ];
  }
  const { focusMinutes, focusChange, bars } = stats;
  const rough = (minutes: number) => shortTime(minutes, HOURS_10);
  const byMonth = "period" in span && span.period === "year";
  const average = Math.round(focusMinutes / (byMonth ? bars.length : daysIn(stats)));
  return [
    { label: "Tập trung", value: shortTime(focusMinutes, brief ? HOURS_10 : HOURS_100), more: changeText(focusMinutes, focusChange, rough, span) },
    { label: "Trung bình", value: rough(average), more: byMonth ? "mỗi tháng" : "mỗi ngày" },
  ];
}

/** "ngày", "tuần" or "tháng" */
export const UNITS: Record<BarUnit, string> = { day: "ngày", week: "tuần", month: "tháng" };

/** "T6, 27/11", "23/11 – 29/11", "Tháng 11, 2026"; `long`: "Thứ Sáu, 27 tháng 11". */
export function barName(bar: DayRange, unit: BarUnit, today: string, long = false): string {
  const { from, to } = bar;
  if (unit === "day") {
    const year = yearOf(from) === yearOf(today) ? "" : long ? `, ${yearOf(from)}` : `/${from.slice(2, 4)}`;
    return (long ? longDate(from) : shortDate(from)) + year;
  }
  // Someone who picks the days can cut a month in two.
  const month = monthRange(from);
  const isWhole = from === month.from && (to === month.to || to === today);
  return unit === "month" && isWhole ? monthTitle(from) : rangeText(bar, today);
}

export interface AxisLabel {
  text: string;
  /** Windows without the room for it: all but the large ones, or those where the two charts are the narrowest. */
  hidden?: "narrow" | "narrowest";
}

/** Days between two dates under many bars of a day. */
const EVERY = 5;
/** Bars of a day that all have their number. */
const NUMBERED = 14;
/** Pixels for one date, and those a chart has beside the labels: in usual windows, and in large ones. */
const DATE = 35;
const [NARROW, LARGE] = [250, 475];

/** What stands under the bars: "T6", the number of the month, a date under every so many of them. */
export function axisLabels(bars: BarDto[], unit: BarUnit, span: StatSpan): AxisLabel[] {
  const toLast = (i: number) => bars.length - 1 - i;
  if (unit === "month") {
    return bars.map(({ from }) => {
      const month = Number(from.slice(5, 7));
      if (bars.length <= 13) return { text: String(month) };
      if (bars.length > 24) return { text: month === 1 ? yearOf(from) : "" };
      return { text: month % 6 === 1 ? `${month}/${yearOf(from)}` : "" };
    });
  }
  if (unit === "week") {
    const [narrow, large] = [NARROW, LARGE].map((width) => Math.ceil((bars.length * DATE) / width));
    return bars.map(({ from }, i) => ({
      text: toLast(i) % large ? "" : dayMonth(from),
      hidden: toLast(i) % narrow ? "narrow" : undefined,
    }));
  }
  if ("period" in span && span.period === "7d") return bars.map(({ from }) => ({ text: weekdayLabel(from) }));
  if (bars.length > NUMBERED) return bars.map(({ from }, i) => ({ text: toLast(i) % EVERY ? "" : dayMonth(from) }));
  const texts = bars.map(({ from }, i) => (!i || from.endsWith("-01") ? dayMonth(from) : String(Number(from.slice(8)))));
  // "25/11" reaches under the next bar.
  return texts.map((text, i) => ({ text, hidden: bars.length > 9 && texts[i - 1]?.length > 4 ? "narrowest" : undefined }));
}

/** The pressed bar has a label in any case. */
export function pressedLabel({ text }: AxisLabel, { from }: DayRange, unit: BarUnit): string {
  return text || (unit === "month" ? `${Number(from.slice(5, 7))}/${yearOf(from)}` : dayMonth(from));
}

/** Someone whose numbers show, with the name they have on the screen. */
export interface Person {
  who: Who;
  name: string;
  /** Their id when it is the partner. */
  ownerId?: string;
  timeZone: string;
  stats: StatisticsDto;
}

/** The colour belongs to the person, also where only one of them shows. */
export const FILL: Record<Who, string> = { me: "bg-ink", partner: "border border-ink bg-accent-2" };

/** "Học", "3 nhãn khác", "Việc riêng tư", "Không có nhãn" */
export function shareName({ part, labels }: LabelShare): string {
  if (part.key === OTHERS && labels.length > 1) return `${labels.length} nhãn khác`;
  return labels[0]?.name ?? (part.key === PRIVATE ? "Việc riêng tư" : "Không có nhãn");
}

/** "6 đúng hạn, 1 trễ", "3 phiên" */
export function detailText(bar: BarDto, measure: Measure): string {
  if (measure === "focusMinutes") return `${bar.sessions} phiên`;
  const late = bar.completed - bar.onTime;
  return `${bar.onTime} đúng hạn${late ? `, ${late} trễ` : ""}`;
}
