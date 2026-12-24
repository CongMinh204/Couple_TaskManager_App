import { describe, expect, it } from "vitest";
import type { HabitDto } from "@/server/dtos/habit";
import { addDays } from "./calendar";
import {
  chainDays,
  chainParts,
  completionRate,
  doneDays,
  isDue,
  recentDays,
  streaks,
  streakStart,
  weeklyDone,
  withChecks,
  withLog,
  type HabitRule,
} from "./habits";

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

describe("the chain of days", () => {
  const chainOf = (rule: HabitRule, checks: Record<string, number>, count: number, today = TODAY) =>
    chainDays(rule, new Set(recentDays(doneDays(rule, checks, today), today)), today, count);
  const startOf = (rule: HabitRule, checks: Record<string, number>, today = TODAY) => {
    const done = doneDays(rule, checks, today);
    return streakStart({ ...rule, currentStreak: streaks(rule, done, today).current, isDoneToday: done.includes(today) }, today);
  };

  it("needs 30 days and the week before them", () => {
    const recent = recentDays(doneDays(DAILY, every("2026-11-01", TODAY), TODAY), TODAY);
    expect(recent).toHaveLength(37);
    expect([recent[0], recent[36]]).toEqual(["2026-11-06", TODAY]);
  });

  it("knows a day by what happened on it", () => {
    // Started on Tuesday 8/12; Thursday 10/12 was missed, and Saturday is not over yet.
    const rule = { ...DAILY, startDate: "2026-12-08" };
    const days = chainOf(rule, { "2026-12-08": 1, "2026-12-09": 1, "2026-12-11": 1 }, 7);
    expect(days.map((d) => d.state)).toEqual(["none", "none", "done", "done", "miss", "done", "wait"]);
    expect(days[6].date).toBe(TODAY);
    expect(chainOf(WORKDAYS, {}, 1)[0].state).toBe("rest");
    // Extra checks on a day off show too.
    expect(chainOf(WORKDAYS, { [TODAY]: 1 }, 1)[0].state).toBe("done");
  });

  it("joins the days of a run, also over days off", () => {
    const mondayWednesdayFriday = { ...DAILY, weekdays: [1, 3, 5] };
    const checks = { "2026-12-02": 1, "2026-12-04": 1, "2026-12-07": 1, "2026-12-08": 1, "2026-12-09": 1 };
    const days = chainOf(mondayWednesdayFriday, checks, 8);
    expect(days.map(({ date, before, state, after }) => [Number(date.slice(8)), before, state, after])).toEqual([
      [5, "done", "rest", "rest"],
      [6, "rest", "rest", "done"],
      [7, "rest", "done", "done"],
      [8, "done", "done", "done"],
      [9, "done", "done", null],
      [10, "done", "rest", null],
      [11, "rest", "miss", null],
      [12, null, "rest", null],
    ]);
  });

  it("sees where a run comes from before the first day of the chain", () => {
    expect(chainOf(DAILY, every("2026-11-01", TODAY), 30)[0]).toMatchObject({ date: "2026-11-13", before: "done" });
    // Seen on a Monday: the last check was a week before the first day of the chain.
    const mondays = { ...DAILY, weekdays: [1] };
    const [first] = chainOf(mondays, { "2026-11-09": 1, "2026-11-16": 1 }, 30, "2026-12-14");
    expect(first).toEqual({ date: "2026-11-15", state: "rest", before: "rest", after: "done" });
  });

  it("does not join a day before the start date", () => {
    expect(chainOf({ ...DAILY, startDate: "2026-12-11" }, every("2026-12-09", TODAY), 2)[0].before).toBeNull();
  });

  it("is drawn with a band for each run and a line over the days off", () => {
    const partsOf = (rule: HabitRule, checks: Record<string, number>, count: number, since: string) =>
      chainParts(chainOf(rule, checks, count), since);
    // The run goes back beyond Sunday 6/12, Tuesday was missed.
    expect(partsOf(DAILY, { ...every("2026-12-01", "2026-12-07"), ...every("2026-12-09", TODAY) }, 7, "2026-12-09")).toEqual({
      bands: [
        { from: 0, to: 2, current: false, cutBefore: true, cutAfter: false },
        { from: 3, to: 7, current: true, cutBefore: false, cutAfter: false },
      ],
      lines: [],
    });
    // From Friday over the weekend to Friday; nothing leads to today, a day off.
    expect(partsOf(WORKDAYS, { "2026-12-04": 1, ...every("2026-12-07", "2026-12-11") }, 9, "2026-12-04")).toEqual({
      bands: [
        { from: 0, to: 1, current: true, cutBefore: false, cutAfter: false },
        { from: 3, to: 8, current: true, cutBefore: false, cutAfter: false },
      ],
      lines: [{ from: 0.5, to: 3.5, current: true }],
    });
    // An extra check on a day off right before the streak: one piece in two colours.
    expect(partsOf(WORKDAYS, every("2026-12-06", "2026-12-11"), 7, "2026-12-07").bands).toEqual([
      { from: 0, to: 1, current: false, cutBefore: false, cutAfter: true },
      { from: 1, to: 6, current: true, cutBefore: true, cutAfter: false },
    ]);
  });

  it("has the current streak from its first day on", () => {
    expect(startOf(DAILY, { ...every("2026-11-20", "2026-12-04"), ...every("2026-12-06", "2026-12-11") })).toBe("2026-12-06");
    expect(startOf(DAILY, every("2026-12-09", TODAY))).toBe("2026-12-09");
    // Seven workdays back from Friday, with the weekend in between.
    expect(startOf(WORKDAYS, every("2026-12-03", "2026-12-11"))).toBe("2026-12-03");
    expect(startOf(DAILY, every("2026-12-01", "2026-12-10"))).toBe("2026-12-13");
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
  const habit = {
    ...DAILY,
    dailyTarget: 2,
    todayCount: 1,
    isDoneToday: false,
    currentStreak: 4,
    longestStreak: 4,
    recentDays: ["2026-12-11"],
  } as HabitDto;
  it("moves the streak when the day becomes done or no longer is", () => {
    const done = withChecks(habit, 1, TODAY);
    expect(done).toMatchObject({ todayCount: 2, isDoneToday: true, currentStreak: 5, longestStreak: 5 });
    expect(done.recentDays).toEqual(["2026-12-11", TODAY]);
    const more = withChecks(done, 1, TODAY);
    expect(more).toMatchObject({ todayCount: 3, currentStreak: 5, recentDays: done.recentDays });
    // 3/2 is still done after one check less (BR-27).
    expect(withChecks(more, -1, TODAY)).toMatchObject({ todayCount: 2, isDoneToday: true, currentStreak: 5 });
    expect(withChecks(done, -1, TODAY)).toMatchObject({ todayCount: 1, isDoneToday: false, currentStreak: 4, recentDays: ["2026-12-11"] });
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
