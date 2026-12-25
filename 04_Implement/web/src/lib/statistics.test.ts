import { describe, expect, it } from "vitest";
import type { DayRange, LabelStatDto, StatSpan } from "@/server/dtos/statistics";
import type { LabelDto } from "@/server/dtos/task";
import { labelQuerySchema, statisticsQuerySchema } from "@/shared/statistics-schema";
import { monthRange, yearRange } from "./calendar";
import { PRIVATE } from "./focus-history";
import {
  barRanges,
  daysIn,
  dayStreak,
  fitsRange,
  labelParts,
  labelShares,
  largestFirst,
  NO_LABEL,
  onTimeRate,
  OTHERS,
  percentsOf,
  previousRange,
  summarize,
  takeWhole,
  type DoneTask,
  type FocusTime,
} from "./statistics";

const ZONE = "Asia/Saigon";
const TODAY = "2026-12-12";
const label = (name: string, color = "ink"): LabelDto => ({ id: name, name, color });
const at = (day: string, clock: string) => new Date(`${day}T${clock}:00+07:00`).toISOString();
const done = (completedAt: string, labelId: string | null = null, isOnTime = true): DoneTask => ({ completedAt, isOnTime, labelId });
const focus = (startedAt: string, minutes: number, labelId: string | null = null, isPrivate = false): FocusTime => ({
  startedAt,
  minutes,
  labelId,
  isPrivate,
});

describe("barRanges", () => {
  const MONDAY = 1;
  const bars = (span: StatSpan, today = TODAY, weekStart = MONDAY) => barRanges(span, today, weekStart);

  it("ends every period today", () => {
    const week = bars({ period: "7d" });
    expect(week).toMatchObject({ from: "2026-12-06", to: TODAY, unit: "day" });
    expect(week.ranges).toHaveLength(7);
    expect([week.ranges[0], week.ranges[6]]).toEqual([
      { from: "2026-12-06", to: "2026-12-06" },
      { from: TODAY, to: TODAY },
    ]);
    const month = bars({ period: "month" });
    expect(month).toMatchObject({ from: "2026-11-13", to: TODAY, unit: "day" });
    expect(month.ranges).toHaveLength(30);
  });

  it("has a bar for each of the last 12 months, also at the end of a long one", () => {
    const year = bars({ period: "year" }, "2026-03-31");
    expect(year).toMatchObject({ from: "2025-04-01", to: "2026-03-31", unit: "month" });
    expect(year.ranges).toHaveLength(12);
    expect(year.ranges[0]).toEqual({ from: "2025-04-01", to: "2025-04-30" });
    expect(year.ranges[10]).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    // The month that is not over ends today.
    expect(bars({ period: "year" }).ranges[11]).toEqual({ from: "2026-12-01", to: TODAY });
  });

  it("has a bar for each picked day, up to 31 of them", () => {
    expect(bars({ from: "2026-12-01", to: TODAY })).toMatchObject({ unit: "day", from: "2026-12-01", to: TODAY });
    expect(bars({ from: "2026-12-01", to: TODAY }).ranges).toHaveLength(12);
    expect(bars({ from: "2026-10-01", to: "2026-10-31" }).unit).toBe("day");
    expect(bars({ from: "2026-10-01", to: "2026-11-01" }).unit).toBe("week");
    expect(bars({ from: TODAY, to: TODAY }).ranges).toEqual([{ from: TODAY, to: TODAY }]);
  });

  it("goes by whole weeks between the first and the last day", () => {
    const { unit, ranges } = bars({ from: "2026-10-01", to: TODAY });
    expect(unit).toBe("week");
    expect(ranges).toHaveLength(11);
    expect(ranges.slice(0, 2)).toEqual([
      { from: "2026-10-01", to: "2026-10-04" },
      { from: "2026-10-05", to: "2026-10-11" },
    ]);
    expect(ranges[10]).toEqual({ from: "2026-12-07", to: TODAY });
    // Weeks that begin on Sunday.
    expect(bars({ from: "2026-10-01", to: TODAY }, TODAY, 7).ranges.slice(0, 2)).toEqual([
      { from: "2026-10-01", to: "2026-10-03" },
      { from: "2026-10-04", to: "2026-10-10" },
    ]);
  });

  it("goes by months from half a year on", () => {
    expect(bars({ from: "2026-06-14", to: TODAY }).unit).toBe("week"); // 182 days
    const { unit, ranges } = bars({ from: "2026-06-13", to: TODAY });
    expect(unit).toBe("month");
    expect(ranges).toHaveLength(7);
    expect([ranges[0], ranges[6]]).toEqual([
      { from: "2026-06-13", to: "2026-06-30" },
      { from: "2026-12-01", to: TODAY },
    ]);
  });

  it("has every day in exactly one bar", () => {
    for (const from of ["2026-12-12", "2026-11-11", "2026-08-30", "2026-02-28", "2024-02-29", "2023-12-13"]) {
      const { ranges } = bars({ from, to: TODAY });
      expect(ranges.reduce((sum, range) => sum + daysIn(range), 0)).toBe(daysIn({ from, to: TODAY }));
      expect(ranges.length).toBeLessThanOrEqual(37);
    }
  });
});

describe("previousRange", () => {
  it("has as many days right before", () => {
    expect(previousRange({ period: "7d" }, TODAY)).toEqual({ from: "2026-11-29", to: "2026-12-05" });
    expect(previousRange({ period: "month" }, TODAY)).toEqual({ from: "2026-10-14", to: "2026-11-12" });
    expect(previousRange({ from: "2026-12-01", to: TODAY }, TODAY)).toEqual({ from: "2026-11-19", to: "2026-11-30" });
    expect(previousRange({ from: "2026-03-01", to: "2026-03-01" }, TODAY)).toEqual({ from: "2026-02-28", to: "2026-02-28" });
  });

  it("compares a year with the same days of the year before", () => {
    expect(previousRange({ period: "year" }, TODAY)).toEqual({ from: "2025-01-01", to: "2025-12-12" });
    expect(previousRange({ period: "year" }, "2028-02-29")).toEqual({ from: "2026-03-01", to: "2027-02-28" });
  });
});

describe("picked days", () => {
  const fits = (from: string, to: string) => fitsRange({ from, to });

  it("are in order and not more than 3 years", () => {
    expect(fits(TODAY, TODAY)).toBe(true);
    expect(fits("2026-12-13", TODAY)).toBe(false);
    expect(fits("2023-12-13", TODAY)).toBe(true);
    expect(fits("2023-12-12", TODAY)).toBe(false);
  });

  it("can be a whole month or year, up to today", () => {
    const week = { from: "2026-12-06", to: TODAY };
    const january = monthRange("2026-01-01");
    expect(takeWhole(week, january, "from", TODAY)).toEqual(january);
    expect(takeWhole(week, yearRange("2025-06-01"), "from", TODAY)).toEqual({ from: "2025-01-01", to: "2025-12-31" });
    expect(takeWhole(week, monthRange(TODAY), "from", TODAY)).toEqual({ from: "2026-12-01", to: TODAY });
  });

  it("keep their first day while the last one is picked", () => {
    const start = { from: "2026-01-05", to: "2026-01-10" };
    const pick = (day: string) => takeWhole(start, monthRange(day), "to", TODAY);
    expect(pick("2026-03-01")).toEqual({ from: "2026-01-05", to: "2026-03-31" });
    expect(pick("2026-01-01")).toEqual({ from: "2026-01-05", to: "2026-01-31" });
    expect(pick(TODAY)).toEqual({ from: "2026-01-05", to: TODAY });
    // A month before the first day takes the place of both.
    expect(pick("2025-11-01")).toEqual({ from: "2025-11-01", to: "2025-11-30" });
  });

  it("are what the API takes, or a period", () => {
    const asked = (query: object) => statisticsQuerySchema.safeParse(query).data;
    expect(asked({ period: "7d" })).toEqual({ period: "7d" });
    expect(asked({ from: "2026-12-01", to: TODAY })).toEqual({ from: "2026-12-01", to: TODAY });
    for (const wrong of [{}, { period: "week" }, { from: "2026-12-01" }, { from: TODAY, to: "2026-12-01" }, { from: "2026-02-30", to: TODAY }])
      expect(asked(wrong)).toBeUndefined();
  });

  it("come with the labels that are asked for", () => {
    const [one, two] = ["8f6bb8a2-3c5e-4a51-9d0f-0d9f1c0a7a11", "8f6bb8a2-3c5e-4a51-9d0f-0d9f1c0a7a12"];
    const asked = (labels: string) => labelQuerySchema.safeParse({ from: TODAY, to: TODAY, labels }).data?.labels;
    expect(asked(NO_LABEL)).toBe(NO_LABEL);
    expect(asked(`${one},${two}`)).toEqual([one, two]);
    for (const wrong of ["", "x", `${one},`, PRIVATE]) expect(asked(wrong)).toBeUndefined();
  });
});

describe("dayStreak (BR-32)", () => {
  it("counts back from today to the first day without a task", () => {
    expect(dayStreak(new Set(["2026-12-12", "2026-12-11", "2026-12-10", "2026-12-08"]), TODAY)).toBe(3);
  });
  it("counts from yesterday while today has none", () => {
    expect(dayStreak(new Set(["2026-12-11", "2026-12-10"]), TODAY)).toBe(2);
  });
  it("is over after a day without a task", () => {
    expect(dayStreak(new Set(["2026-12-10", "2026-12-09"]), TODAY)).toBe(0);
    expect(dayStreak(new Set(), TODAY)).toBe(0);
  });
  it("goes on over a new year", () => {
    expect(dayStreak(new Set(["2027-01-01", "2026-12-31"]), "2027-01-01")).toBe(2);
  });
});

describe("onTimeRate", () => {
  it("is a whole number", () => expect(onTimeRate(28, 32)).toBe(88));
  it("is not known without a completed task", () => expect(onTimeRate(0, 0)).toBeNull());
  it("is 100 only when every task was on time", () => {
    expect(onTimeRate(7, 7)).toBe(100);
    expect(onTimeRate(399, 400)).toBe(99);
  });
});

describe("summarize", () => {
  const [study, home] = [label("Học"), label("Nhà")];
  const { ranges } = barRanges({ period: "7d" }, TODAY, 1);

  it("puts everything on the day it happened on in the time zone of the owner", () => {
    const { bars } = summarize(
      ranges,
      ZONE,
      [],
      [done(at("2026-12-06", "00:00")), done(at("2026-12-11", "23:59")), done(at("2026-12-12", "00:01"))],
      [focus(at("2026-12-11", "23:50"), 25)],
    );
    expect(bars.map((b) => b.completed)).toEqual([1, 0, 0, 0, 0, 1, 1]);
    expect(bars.map((b) => b.focusMinutes)).toEqual([0, 0, 0, 0, 0, 25, 0]);
    // 17:30 UTC on 11/12 is the next day in Saigon, and still the same one in London.
    const late = [done("2026-12-11T17:30:00Z")];
    expect(summarize(ranges, ZONE, [], late, []).bars[6].completed).toBe(1);
    expect(summarize(ranges, "Europe/London", [], late, []).bars[5].completed).toBe(1);
  });

  it("adds up weeks and months", () => {
    const year = barRanges({ period: "year" }, TODAY, 1).ranges;
    const tasks = [done(at("2026-01-01", "00:00")), done(at("2026-11-30", "23:59")), done(at("2026-12-01", "00:00")), done(at(TODAY, "09:00"))];
    expect(summarize(year, ZONE, [], tasks, []).bars.map((b) => b.completed)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2]);
    const weeks = barRanges({ from: "2026-11-05", to: TODAY }, TODAY, 1).ranges;
    expect(summarize(weeks, ZONE, [], tasks.slice(1), []).bars.map((b) => b.completed)).toEqual([0, 0, 0, 0, 2, 1]);
  });

  it("has what each label did, in a bar and in all of them", () => {
    const [day, next] = [at("2026-12-10", "10:00"), at("2026-12-11", "10:00")];
    const stats = summarize(
      ranges,
      ZONE,
      [study, home, label("Chưa dùng")],
      [done(day, "Nhà"), done(day, "Học"), done(day, "Học", false), done(day), done(next, "Học")],
      [focus(day, 50, "Học"), focus(day, 25), focus(day, 30, null, true), focus(next, 15, "Nhà")],
    );
    expect(stats).toMatchObject({ completed: 5, onTime: 4, onTimeRate: 80, focusMinutes: 120 });
    expect(stats.byLabel).toEqual([
      { key: "Học", label: study, completed: 3, focusMinutes: 50 },
      { key: "Nhà", label: home, completed: 1, focusMinutes: 15 },
      { key: PRIVATE, label: null, completed: 0, focusMinutes: 30 },
      { key: NO_LABEL, label: null, completed: 1, focusMinutes: 25 },
    ]);
    expect(stats.bars[4]).toMatchObject({ completed: 4, onTime: 3, focusMinutes: 105, sessions: 3 });
    expect(stats.bars[4].labels).toHaveLength(4);
    expect(stats.bars[5]).toMatchObject({ completed: 1, onTime: 1, focusMinutes: 15, sessions: 1 });
    expect(stats.bars[5].labels).toEqual([
      { key: "Học", completed: 1, focusMinutes: 0 },
      { key: "Nhà", completed: 0, focusMinutes: 15 },
    ]);
    expect(stats.bars[6].labels).toEqual([]);
  });

  it("does not lose a label that was made while it was reading", () => {
    const stats = summarize(ranges, ZONE, [study], [done(at(TODAY, "10:00"), "Mới")], []);
    expect(stats.byLabel).toEqual([{ key: NO_LABEL, label: null, completed: 1, focusMinutes: 0 }]);
  });

  it("is empty without anything", () => {
    const stats = summarize(ranges, ZONE, [study], [], []);
    expect(stats).toMatchObject({ completed: 0, onTime: 0, onTimeRate: null, focusMinutes: 0, byLabel: [] });
    expect(stats.bars).toHaveLength(7);
  });
});

describe("parts of a column", () => {
  const row = (of: LabelDto | null, completed: number, focusMinutes = 0, key = of?.id ?? NO_LABEL): LabelStatDto => ({
    key,
    label: of,
    completed,
    focusMinutes,
  });
  const names = (range: ReturnType<typeof labelShares>) => range.map((s) => [s.part.key, s.amount, s.percent]);

  it("has the label with the most first and what has no name last", () => {
    const rows = [row(label("Nhà"), 1), row(label("Học"), 3, 50), row(null, 0, 40, PRIVATE), row(null, 5, 10)];
    const parts = labelParts(rows, "completed");
    expect(parts.map((p) => p.key)).toEqual(["Học", "Nhà", NO_LABEL]);
    expect(names(labelShares(parts, rows, "completed"))).toEqual([
      ["Học", 3, 33],
      ["Nhà", 1, 11],
      [NO_LABEL, 5, 56],
    ]);
    expect(labelParts(rows, "focusMinutes").map((p) => p.key)).toEqual(["Học", PRIVATE, NO_LABEL]);
  });

  it("keeps its order in every bar, and lists the largest first", () => {
    const rows = [row(label("Học"), 9), row(label("Nhà"), 4), row(null, 6)];
    const parts = labelParts(rows, "completed");
    const day: DayRange & { labels: LabelStatDto[] } = { from: TODAY, to: TODAY, labels: [row(null, 5), row(label("Nhà"), 3), row(label("Học"), 1)] };
    const shares = labelShares(parts, day.labels, "completed");
    expect(shares.map((s) => s.part.key)).toEqual(["Học", "Nhà", NO_LABEL]);
    expect(largestFirst(shares).map((s) => s.part.key)).toEqual(["Nhà", "Học", NO_LABEL]);
    expect(labelShares(parts, [row(label("Nhà"), 2)], "completed").map((s) => [s.part.key, s.percent])).toEqual([["Nhà", 100]]);
  });

  it("tells labels of one colour apart, in the same way for tasks and time", () => {
    const rows = [row(label("a", "ink"), 1, 5), row(label("b", "accent"), 9, 0), row(label("c", "ink"), 8, 90), row(label("d", "ink"), 3, 1)];
    const shades = (measure: "completed" | "focusMinutes") => Object.fromEntries(labelParts(rows, measure).map((p) => [p.key, p.shade]));
    expect(shades("completed")).toEqual({ a: 0, b: 0, c: 1, d: 2 });
    expect(shades("focusMinutes")).toEqual({ a: 0, c: 1, d: 2 });
  });

  it("puts the smallest of more than 7 labels together", () => {
    const seven = "abcdefg".split("").map((name, i) => row(label(name), 20 - i));
    expect(labelParts(seven, "completed")).toHaveLength(7);
    const rows = [...seven, row(label("h"), 2), row(label("i"), 1), row(null, 30)];
    const parts = labelParts(rows, "completed");
    expect(parts.map((p) => p.key)).toEqual(["a", "b", "c", "d", "e", "f", OTHERS, NO_LABEL]);
    expect(parts[6].labels.map((l) => l.name)).toEqual(["g", "h", "i"]);
    const day = labelShares(parts, [row(label("i"), 4), row(label("h"), 1), row(label("a"), 1)], "completed");
    expect(largestFirst(day).map((s) => [s.part.key, s.labels.map((l) => l.name).join(), s.amount])).toEqual([
      ["a", "a", 1],
      [OTHERS, "h,i", 5],
    ]);
  });
});

describe("percentsOf", () => {
  it("says the same for equal parts", () => expect(percentsOf([1, 1, 1])).toEqual([33, 33, 33]));
  it("is 0 or 100 only when that is all", () => {
    expect(percentsOf([1000, 1])).toEqual([99, 1]);
    expect(percentsOf([7])).toEqual([100]);
    expect(percentsOf([])).toEqual([]);
  });
});
