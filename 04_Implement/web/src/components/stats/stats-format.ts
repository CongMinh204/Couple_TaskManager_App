import { focusLabel } from "@/components/tasks/task-format";
import type { Who } from "@/hooks/use-statistics";
import type { Texts } from "@/i18n/vi";
import { monthRange, weekdayOf } from "@/lib/calendar";
import { PRIVATE } from "@/lib/focus-history";
import { daysIn, OTHERS, type LabelShare, type Measure } from "@/lib/statistics";
import type { BarDto, BarUnit, DayRange, StatisticsDto, StatPeriod, StatSpan } from "@/server/dtos/statistics";

export const PERIODS: StatPeriod[] = ["7d", "month", "year"];

const yearOf = (date: string) => date.slice(0, 4);

/** The first and the last day: "1/12" and "12/12", with the years when one of them is not in the year of `today`. */
function endsText({ dates }: Texts, { from, to }: DayRange, today: string): string[] {
  const withYear = [from, to].some((day) => yearOf(day) !== yearOf(today));
  const say = (day: string) => dates.dayMonth(day, withYear);
  return from === to ? [say(from)] : [say(from), say(to)];
}

/** "1/12 – 12/12" */
export const rangeText = (t: Texts, range: DayRange, today: string) => endsText(t, range, today).join(" – ");

const beforeText = ({ stats }: Texts, span: StatSpan) => ("period" in span ? stats.before[span.period] : stats.daysBefore(daysIn(span)));

/** "7 ngày qua", "1/12 – 12/12" */
export const spanText = (t: Texts, span: StatSpan, today: string) => ("period" in span ? t.stats.past[span.period] : rangeText(t, span, today));

/** "cả 7 ngày" */
export const wholeText = ({ stats }: Texts, span: StatSpan) => ("period" in span ? stats.whole[span.period] : stats.wholeDays(daysIn(span)));

const HOURS_100 = 6000;
const HOURS_10 = 600;

/** "45p", "1g 15p", and only the hours from `whole` minutes on. */
const shortTime = ({ time }: Texts, minutes: number, whole: number) =>
  minutes < 60 ? time.shortMinutes(minutes) : minutes < whole ? time.short(minutes) : time.shortHours(Math.round(minutes / 60));

interface MeasureTexts {
  title: string;
  empty: string;
  /** An amount on the screen, and for those who hear it. */
  say: (n: number) => string;
  spoken: (n: number) => string;
}

/** What each of the two cards is called, and how it says a number. */
export function measureTexts(t: Texts, measure: Measure): MeasureTexts {
  if (measure === "completed") return { title: t.stats.completed, empty: t.stats.noneCompleted, say: t.tasks.count, spoken: t.tasks.count };
  return { title: t.stats.focus, empty: t.stats.noFocus, say: (n) => shortTime(t, n, HOURS_100), spoken: (n) => focusLabel(t, 60 * n) };
}

/** "Chưa có việc nào hoàn thành trong 7 ngày qua" */
export function emptyText(t: Texts, measure: Measure, span: StatSpan, today: string): string {
  const { empty } = measureTexts(t, measure);
  if ("period" in span) return t.stats.nothingIn(empty, t.stats.past[span.period]);
  const [from, to] = endsText(t, span, today);
  return to ? t.stats.nothingBetween(empty, from, to) : t.stats.nothingOn(empty, from);
}

/** "+6 so với 7 ngày trước"; nothing while there is nothing in both. */
function changeText(t: Texts, now: number, change: number, say: (n: number) => string, span: StatSpan): string | null {
  const before = beforeText(t, span);
  if (!change) return now ? t.stats.same(before) : null;
  return t.stats.changed(`${change > 0 ? "+" : "−"}${say(Math.abs(change))}`, before);
}

export interface Fact {
  label: string;
  value: string;
  more: string | null;
  /** `more` where there is little room. */
  short?: string;
}

/** The two numbers over a chart: how much, and how well (on time) or how much on a day. `brief`: no minutes from 10 hours on. */
export function factsOf(t: Texts, stats: StatisticsDto, measure: Measure, span: StatSpan, brief = false): Fact[] {
  if (measure === "completed") {
    const { completed, completedChange, onTime, onTimeRate } = stats;
    return [
      { label: t.stats.completed, value: String(completed), more: changeText(t, completed, completedChange, String, span) },
      { label: t.stats.onTime, value: onTimeRate === null ? "–" : `${onTimeRate}%`, more: completed ? t.stats.onTimeOf(onTime, completed) : null },
    ];
  }
  const { focusMinutes, focusChange, bars } = stats;
  const rough = (minutes: number) => shortTime(t, minutes, HOURS_10);
  const byMonth = "period" in span && span.period === "year";
  const average = Math.round(focusMinutes / (byMonth ? bars.length : daysIn(stats)));
  return [
    { label: t.stats.focus, value: shortTime(t, focusMinutes, brief ? HOURS_10 : HOURS_100), more: changeText(t, focusMinutes, focusChange, rough, span) },
    {
      label: t.stats.average,
      value: rough(average),
      more: byMonth ? t.stats.perMonth : t.stats.perDay,
      short: byMonth ? t.stats.perMonthShort : t.stats.perDayShort,
    },
  ];
}

/** "T6, 27/11", "23/11 – 29/11", "Tháng 11, 2026"; `long`: "Thứ Sáu, 27 tháng 11". */
export function barName(t: Texts, bar: DayRange, unit: BarUnit, today: string, long = false): string {
  const { from, to } = bar;
  if (unit === "day") return (long ? t.dates.long : t.dates.short)(from, yearOf(from) !== yearOf(today));
  // Someone who picks the days can cut a month in two.
  const month = monthRange(from);
  const isWhole = from === month.from && (to === month.to || to === today);
  return unit === "month" && isWhole ? t.dates.month(from) : rangeText(t, bar, today);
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
export function axisLabels({ dates }: Texts, bars: BarDto[], unit: BarUnit, span: StatSpan): AxisLabel[] {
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
      text: toLast(i) % large ? "" : dates.dayMonth(from),
      hidden: toLast(i) % narrow ? "narrow" : undefined,
    }));
  }
  if ("period" in span && span.period === "7d") return bars.map(({ from }) => ({ text: dates.weekdays[weekdayOf(from)] }));
  if (bars.length > NUMBERED) return bars.map(({ from }, i) => ({ text: toLast(i) % EVERY ? "" : dates.dayMonth(from) }));
  const texts = bars.map(({ from }, i) => (!i || from.endsWith("-01") ? dates.dayMonth(from) : String(Number(from.slice(8)))));
  // "25/11", or "25.11.", reaches under the next bar.
  const reaches = (text = "") => text.replace(/\D/g, "").length > 3;
  return texts.map((text, i) => ({ text, hidden: bars.length > 9 && reaches(texts[i - 1]) ? "narrowest" : undefined }));
}

/** The pressed bar has a label in any case. */
export function pressedLabel({ dates }: Texts, { text }: AxisLabel, { from }: DayRange, unit: BarUnit): string {
  return text || (unit === "month" ? `${Number(from.slice(5, 7))}/${yearOf(from)}` : dates.dayMonth(from));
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
export function shareName(t: Texts, { part, labels }: LabelShare): string {
  if (part.key === OTHERS && labels.length > 1) return t.stats.otherLabels(labels.length);
  return labels[0]?.name ?? (part.key === PRIVATE ? t.couple.privateTask : t.stats.withoutLabel);
}

/** "6 đúng hạn, 1 trễ", "3 phiên" */
export function detailText(t: Texts, bar: BarDto, measure: Measure): string {
  if (measure === "focusMinutes") return t.timer.sessions(bar.sessions);
  const late = bar.completed - bar.onTime;
  return late ? t.stats.onTimeAndLate(bar.onTime, late) : t.stats.onTimeCount(bar.onTime);
}
