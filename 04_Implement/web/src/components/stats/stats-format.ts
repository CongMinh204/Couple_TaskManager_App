import { dayMonth, shortDate } from "@/components/tasks/task-format";
import { minutesText } from "@/components/timer/history-format";
import type { Who } from "@/hooks/use-statistics";
import { monthTitle, weekdayLabel } from "@/lib/calendar";
import type { Measure } from "@/lib/statistics";
import { hoursMinutes } from "@/lib/timer";
import type { StatisticsDto, StatPeriod } from "@/server/dtos/statistics";

export const PERIODS: { value: StatPeriod; label: string }[] = [
  { value: "7d", label: "7 ngày" },
  { value: "month", label: "Tháng" },
  { value: "year", label: "Năm" },
];

const BEFORE: Record<StatPeriod, string> = { "7d": "7 ngày trước", month: "30 ngày trước", year: "năm trước" };
const PAST: Record<StatPeriod, string> = { "7d": "7 ngày qua", month: "30 ngày qua", year: "12 tháng qua" };
export const EACH: Record<StatPeriod, string> = { "7d": "mỗi ngày", month: "mỗi ngày", year: "mỗi tháng" };

/** "45p", "1g 15p", and only the hours from `whole` minutes on. */
const shortTime = (minutes: number, whole: number) =>
  minutes < 60 ? `${minutes}p` : minutes < whole ? hoursMinutes(minutes) : `${Math.round(minutes / 60)}g`;

const HOURS_100 = 6000;
const HOURS_10 = 600;

/** The two cards: what they are called, and a value alone, beside a name and on its bar. */
export const MEASURES: Record<
  Measure,
  { title: string; empty: string; alone: (n: number) => string; named: (n: number) => string; onBar: (n: number, period: StatPeriod) => string }
> = {
  completed: {
    title: "Việc hoàn thành",
    empty: "Chưa có việc nào hoàn thành",
    alone: (n) => `${n} việc`,
    named: String,
    onBar: String,
  },
  focusMinutes: {
    title: "Tập trung",
    empty: "Chưa có phiên tập trung nào",
    alone: minutesText,
    named: (n) => shortTime(n, HOURS_100),
    onBar: (n, period) => shortTime(n, period === "year" ? 60 : HOURS_10),
  },
};

/** "Chưa có việc nào hoàn thành trong 7 ngày qua" */
export const emptyText = (measure: Measure, period: StatPeriod) => `${MEASURES[measure].empty} trong ${PAST[period]}`;

/** "+6 so với 7 ngày trước"; nothing while there is nothing in both periods. */
function changeText(now: number, change: number, say: (n: number) => string, period: StatPeriod): string | null {
  if (!change) return now ? `Bằng ${BEFORE[period]}` : null;
  return `${change > 0 ? "+" : "−"}${say(Math.abs(change))} so với ${BEFORE[period]}`;
}

export interface Fact {
  label: string;
  value: string;
  more: string | null;
}

/** The two numbers over a chart: how much, and how well (on time) or how much on a day. */
export function factsOf(stats: StatisticsDto, measure: Measure, period: StatPeriod): Fact[] {
  if (measure === "completed") {
    const { completed, completedChange, onTime, onTimeRate } = stats;
    return [
      { label: "Việc hoàn thành", value: String(completed), more: changeText(completed, completedChange, String, period) },
      { label: "Đúng hạn", value: onTimeRate === null ? "–" : `${onTimeRate}%`, more: completed ? `${onTime}/${completed} việc` : null },
    ];
  }
  const { focusMinutes, focusChange, bars } = stats;
  const rough = (minutes: number) => shortTime(minutes, HOURS_10);
  return [
    { label: "Tập trung", value: shortTime(focusMinutes, HOURS_100), more: changeText(focusMinutes, focusChange, rough, period) },
    { label: "Trung bình", value: rough(Math.round(focusMinutes / bars.length)), more: EACH[period] },
  ];
}

/** "T6, 27/11"; "Tháng 11, 2026" for a bar of the year. */
export const barName = (date: string, period: StatPeriod) => (period === "year" ? monthTitle(date) : shortDate(date));

/** Days between two dates under the bars of a month. */
const EVERY = 5;

/** What stands under a bar: "T6", the number of the month, or every fifth day up to the last one. */
export function barLabel(date: string, period: StatPeriod, daysToLast: number): string {
  if (period === "7d") return weekdayLabel(date);
  if (period === "year") return String(Number(date.slice(5, 7)));
  return daysToLast % EVERY ? "" : dayMonth(date);
}

/** Someone whose numbers show, with the name they have on the screen. */
export interface Person {
  who: Who;
  name: string;
  stats: StatisticsDto;
}

/** The colour belongs to the person, also where only one of them shows. */
export const FILL: Record<Who, string> = { me: "bg-ink", partner: "border border-ink bg-accent-2" };
