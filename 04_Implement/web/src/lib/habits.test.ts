import { describe, expect, it } from "vitest";
import type { HabitDto } from "@/server/dtos/habit";
import { addDays } from "./calendar";
import { completionRate, doneDays, isDue, streaks, weeklyDone, withChecks, withLog, type HabitRule } from "./habits";

const TODAY = "2026-12-12"; // a Saturday
const DAILY: HabitRule = { weekdays: [1, 2, 3, 4, 5, 6, 7], dailyTarget: 1, startDate: "2026-11-01" };
const WORKDAYS: HabitRule = { ...DAILY, weekdays: [1, 2, 3, 4, 5] };

/** One check on every day from `from` to `to`. */
function every(from: string, to: string, count = 1): Record<string, number> {
  const checks: Record<string, number> = {};
  for (let day = from; day <= to; day = addDays(day, 1)) checks[day] = count;
  return checks;
}
const streaksOf = (rule: HabitRule, checks: Record<string, number>, today = TODAY) => streaks(rule, doneDays(rule, checks, today), today);
const rateOf = (rule: HabitRule, checks: Record<string, number>, today = TODAY) => completionRate(rule, doneDays(rule, checks, today), today);

describe("doneDays (BR-27)", () => {
  it("needs the target, and takes more", () => {
    const rule = { ...DAILY, dailyTarget: 8 };
    expect(doneDays(rule, { "2026-12-12": 10, "2026-12-10": 8, "2026-12-11": 7 }, TODAY)).toEqual(["2026-12-10", "2026-12-12"]);
  });
  it("leaves out what is before the start date", () => {
    expect(doneDays({ ...DAILY, startDate: "2026-12-11" }, every("2026-12-09", TODAY), TODAY)).toEqual(["2026-12-11", TODAY]);
  });
});

describe("streaks (BR-29)", () => {
  it("counts back from yesterday until today is done", () => {
    expect(streaksOf(DAILY, every("2026-12-01", "2026-12-11"))).toEqual({ current: 11, longest: 11 });
    expect(streaksOf(DAILY, every("2026-12-01", TODAY))).toEqual({ current: 12, longest: 12 });
  });
  it("is over after a missed day", () => {
    expect(streaksOf(DAILY, every("2026-12-01", "2026-12-10"))).toEqual({ current: 0, longest: 10 });
    expect(streaksOf(DAILY, {})).toEqual({ current: 0, longest: 0 });
  });
  it("keeps the longest run", () => {
    expect(streaksOf(DAILY, { ...every("2026-11-02", "2026-11-22"), ...every("2026-12-10", TODAY) })).toEqual({ current: 3, longest: 21 });
  });
  it("skips the weekdays the habit is not meant for", () => {
    // Monday 30/11 to Friday 11/12, seen on a Saturday, a Sunday and the Monday after.
    const checks = every("2026-11-30", "2026-12-11");
    for (const today of ["2026-12-12", "2026-12-13", "2026-12-14"]) expect(streaksOf(WORKDAYS, checks, today).current).toBe(10);
    expect(streaksOf(WORKDAYS, checks, "2026-12-15").current).toBe(0);
  });
  it("does not count a check on such a day", () => {
    expect(streaksOf(WORKDAYS, every("2026-12-07", TODAY))).toEqual({ current: 5, longest: 5 });
  });
  it("starts again at the start date", () => {
    expect(streaksOf({ ...DAILY, startDate: "2026-12-10" }, every("2026-12-01", TODAY)).current).toBe(3);
  });
  it("counts weeks for a habit on one weekday", () => {
    const sundays = { ...DAILY, weekdays: [7] };
    expect(streaksOf(sundays, { "2026-11-22": 1, "2026-11-29": 1, "2026-12-06": 1 })).toEqual({ current: 3, longest: 3 });
  });
});

describe("completionRate (OI-12)", () => {
  it("is done days out of due days, today only once it is done", () => {
    const rule = { ...DAILY, startDate: "2026-12-03" };
    expect(rateOf(rule, every("2026-12-03", "2026-12-11"))).toBe(100);
    expect(rateOf(rule, every("2026-12-03", "2026-12-08"))).toBe(66);
    expect(rateOf(rule, every("2026-12-08", TODAY))).toBe(50);
  });
  it("looks at the habit's weekdays only", () => {
    // Tuesday 1/12 to Friday 11/12 has 9 workdays; the weekend checks do not count.
    const rule = { ...WORKDAYS, startDate: "2026-12-01" };
    expect(rateOf(rule, every("2026-12-01", "2026-12-06"))).toBe(44);
  });
  it("is 0 before there is a day to count", () => {
    expect(rateOf({ ...DAILY, startDate: TODAY }, {})).toBe(0);
    expect(rateOf({ ...DAILY, startDate: "2027-01-01" }, {})).toBe(0);
  });
});

describe("weeklyDone", () => {
  it("counts by the viewer's weeks", () => {
    const done = doneDays(DAILY, every("2026-11-28", TODAY), TODAY);
    expect(weeklyDone(done, TODAY, 1)).toEqual([0, 2, 7, 6]);
    expect(weeklyDone(done, TODAY, 7)).toEqual([0, 1, 7, 7]);
  });
});

describe("after a tap", () => {
  const habit = { ...DAILY, dailyTarget: 2, todayCount: 1, isDoneToday: false, currentStreak: 4, longestStreak: 4 } as HabitDto;
  it("moves the streak when the day becomes done or no longer is", () => {
    const done = withChecks(habit, 1, TODAY);
    expect(done).toMatchObject({ todayCount: 2, isDoneToday: true, currentStreak: 5, longestStreak: 5 });
    expect(withChecks(done, 1, TODAY)).toMatchObject({ todayCount: 3, currentStreak: 5 });
    expect(withChecks(done, -1, TODAY)).toMatchObject({ todayCount: 1, isDoneToday: false, currentStreak: 4 });
    expect(withChecks(habit, -5, TODAY).todayCount).toBe(0);
  });
  it("leaves it alone on a day the habit is not meant for", () => {
    expect(isDue(WORKDAYS, TODAY)).toBe(false);
    expect(withChecks({ ...habit, weekdays: [1] }, 1, TODAY)).toMatchObject({ isDoneToday: true, currentStreak: 4 });
  });
  it("changes one day of the month", () => {
    const logs = [{ date: "2026-12-10", count: 2 }];
    expect(withLog(logs, "2026-12-11", 8)).toEqual([...logs, { date: "2026-12-11", count: 8 }]);
    expect(withLog(logs, "2026-12-10", -2)).toEqual([]);
  });
});
