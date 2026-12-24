import { describe, expect, it } from "vitest";
import type { LabelStatDto } from "@/server/dtos/statistics";
import type { LabelDto } from "@/server/dtos/task";
import { barDates, dayStreak, labelShares, onTimeRate, previousRange, summarize, type DoneTask, type FocusTime } from "./statistics";

const ZONE = "Asia/Saigon";
const label = (name: string): LabelDto => ({ id: name, name, color: "ink" });
const at = (day: string, clock: string) => new Date(`${day}T${clock}:00+07:00`).toISOString();
const done = (completedAt: string, of: LabelDto | null = null, isOnTime = true): DoneTask => ({ completedAt, isOnTime, label: of });
const focus = (startedAt: string, minutes: number, of: LabelDto | null = null, isPrivate = false): FocusTime => ({
  startedAt,
  minutes,
  label: of,
  isPrivate,
});

describe("periods", () => {
  it("ends every period today", () => {
    const week = barDates("7d", "2026-12-12");
    expect(week).toHaveLength(7);
    expect([week[0], week[6]]).toEqual(["2026-12-06", "2026-12-12"]);
    const month = barDates("month", "2026-12-12");
    expect(month).toHaveLength(30);
    expect([month[0], month[29]]).toEqual(["2026-11-13", "2026-12-12"]);
  });

  it("has a bar for each of the last 12 months, also at the end of a long one", () => {
    const year = barDates("year", "2026-03-31");
    expect(year).toHaveLength(12);
    expect(year.slice(0, 2)).toEqual(["2025-04-01", "2025-05-01"]);
    expect(year.slice(-2)).toEqual(["2026-02-01", "2026-03-01"]);
  });

  it("compares with as many days right before", () => {
    expect(previousRange("7d", "2026-12-12")).toEqual({ from: "2026-11-29", to: "2026-12-05" });
    expect(previousRange("month", "2026-12-12")).toEqual({ from: "2026-10-14", to: "2026-11-12" });
  });

  it("compares a year with the same days of the year before", () => {
    expect(previousRange("year", "2026-12-12")).toEqual({ from: "2025-01-01", to: "2025-12-12" });
    expect(previousRange("year", "2028-02-29")).toEqual({ from: "2026-03-01", to: "2027-02-28" });
  });
});

describe("dayStreak (BR-32)", () => {
  const today = "2026-12-12";
  it("counts back from today to the first day without a task", () => {
    expect(dayStreak(new Set(["2026-12-12", "2026-12-11", "2026-12-10", "2026-12-08"]), today)).toBe(3);
  });
  it("counts from yesterday while today has none", () => {
    expect(dayStreak(new Set(["2026-12-11", "2026-12-10"]), today)).toBe(2);
  });
  it("is over after a day without a task", () => {
    expect(dayStreak(new Set(["2026-12-10", "2026-12-09"]), today)).toBe(0);
    expect(dayStreak(new Set(), today)).toBe(0);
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
  const study = label("Học");
  const home = label("Nhà");
  const dates = barDates("7d", "2026-12-12");

  it("puts everything on the day it happened on in the time zone of the owner", () => {
    const { bars } = summarize(
      dates,
      ZONE,
      [done(at("2026-12-06", "00:00")), done(at("2026-12-11", "23:59")), done(at("2026-12-12", "00:01"))],
      [focus(at("2026-12-11", "23:50"), 25)],
    );
    expect(bars.map((b) => b.completed)).toEqual([1, 0, 0, 0, 0, 1, 1]);
    expect(bars.map((b) => b.focusMinutes)).toEqual([0, 0, 0, 0, 0, 25, 0]);
    // 17:30 UTC on 11/12 is the next day in Saigon, and still the same one in London.
    const late = [done("2026-12-11T17:30:00Z")];
    expect(summarize(dates, ZONE, late, []).bars[6].completed).toBe(1);
    expect(summarize(dates, "Europe/London", late, []).bars[5].completed).toBe(1);
  });

  it("adds up the months of a year", () => {
    const year = barDates("year", "2026-12-12");
    const { bars } = summarize(
      year,
      ZONE,
      [done(at("2026-01-01", "00:00")), done(at("2026-11-30", "23:59")), done(at("2026-12-01", "00:00")), done(at("2026-12-12", "09:00"))],
      [],
    );
    expect(bars.map((b) => b.completed)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2]);
  });

  it("has the totals and a row for each label", () => {
    const day = at("2026-12-10", "10:00");
    const stats = summarize(
      dates,
      ZONE,
      [done(day, study), done(day, study, false), done(day, home), done(day)],
      [focus(day, 50, study), focus(day, 25), focus(day, 30, null, true)],
    );
    expect(stats).toMatchObject({ completed: 4, onTime: 3, onTimeRate: 75, focusMinutes: 105 });
    expect(stats.byLabel).toEqual([
      { label: study, isPrivate: false, completed: 2, focusMinutes: 50 },
      { label: home, isPrivate: false, completed: 1, focusMinutes: 0 },
      { label: null, isPrivate: false, completed: 1, focusMinutes: 25 },
      { label: null, isPrivate: true, completed: 0, focusMinutes: 30 },
    ]);
  });

  it("is empty without anything", () => {
    const stats = summarize(dates, ZONE, [], []);
    expect(stats).toMatchObject({ completed: 0, onTime: 0, onTimeRate: null, focusMinutes: 0, byLabel: [] });
    expect(stats.bars).toHaveLength(7);
  });
});

describe("labelShares", () => {
  const row = (of: LabelDto | null, completed: number, focusMinutes: number, isPrivate = false): LabelStatDto => ({
    label: of,
    isPrivate,
    completed,
    focusMinutes,
  });
  const rows = [row(null, 5, 10), row(null, 0, 40, true), row(label("Nhà"), 1, 0), row(label("Học"), 3, 50)];

  it("has the largest share first and what has no name last", () => {
    expect(labelShares(rows, "completed").map((s) => [s.label?.name ?? null, s.amount, s.percent])).toEqual([
      ["Học", 3, 33],
      ["Nhà", 1, 11],
      [null, 5, 56],
    ]);
    expect(labelShares(rows, "focusMinutes").map((s) => [s.label?.name ?? s.isPrivate, s.percent])).toEqual([
      ["Học", 50],
      [true, 40],
      [false, 10],
    ]);
  });

  it("makes 100 together", () => {
    const thirds = ["a", "b", "c"].map((name) => row(label(name), 1, 0));
    expect(labelShares(thirds, "completed").reduce((sum, s) => sum + s.percent, 0)).toBe(100);
  });
});
