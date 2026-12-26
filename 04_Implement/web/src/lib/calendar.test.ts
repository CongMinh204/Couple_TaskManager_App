import { describe, expect, it } from "vitest";
import { vi } from "@/i18n/vi";
import type { TaskDto } from "@/server/dtos/task";
import {
  addDays,
  addMonths,
  bucketByDay,
  dayBlocks,
  hourRange,
  monthCells,
  monthRange,
  monthWeeks,
  taskDay,
  threeDays,
  twelveYears,
  weekDays,
  weekRange,
  weekdayHeaders,
  yearMonths,
  yearRange,
} from "./calendar";

function task(over: Partial<TaskDto>): TaskDto {
  return {
    id: Math.random().toString(36).slice(2),
    ownerId: "u",
    title: "t",
    notes: null,
    dueDate: "2026-12-12",
    isAllDay: true,
    startAt: null,
    endAt: null,
    leadMinutes: null,
    priority: "medium",
    status: "todo",
    isPrivate: false,
    isOnTime: null,
    completedAt: null,
    label: null,
    seriesId: null,
    recurrence: null,
    subtasks: [],
    focusSeconds: 0,
    ownerTimeZone: "Asia/Saigon",
    ...over,
  };
}

describe("date maths", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("moves by months and keeps day 31 on the last day of shorter months", () => {
    expect(addMonths("2026-12-12", 1)).toBe("2027-01-12");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-03-31", -1)).toBe("2026-02-28");
  });
  it("knows the first and last day of a month", () => {
    expect(monthRange("2028-02-10")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });
});

describe("week and month grids", () => {
  it("starts the week on Monday: 7/12 – 13/12/2026 contains the 12th", () => {
    expect(weekRange("2026-12-12", 1)).toEqual({ from: "2026-12-07", to: "2026-12-13" });
  });
  it("starts the week on Sunday", () => {
    expect(weekRange("2026-12-12", 7)).toEqual({ from: "2026-12-06", to: "2026-12-12" });
    expect(weekDays("2026-12-13", 7)[0]).toBe("2026-12-13");
  });
  it("does not shift the week when the date is the first day of it", () => {
    expect(weekRange("2026-12-07", 1).from).toBe("2026-12-07");
  });
  it("labels the columns from the first day of the week", () => {
    expect(weekdayHeaders(1, vi.dates.weekdays)).toEqual(["T2", "T3", "T4", "T5", "T6", "T7", "CN"]);
    expect(weekdayHeaders(7, vi.dates.weekdays)).toEqual(["CN", "T2", "T3", "T4", "T5", "T6", "T7"]);
  });
  it("puts 1/12/2026 (a Tuesday) in the second column with Monday first, the third with Sunday first", () => {
    const monday = monthCells("2026-12-15", 1);
    expect(monday.findIndex((c) => c === "2026-12-01")).toBe(1);
    expect(monday.filter(Boolean)).toHaveLength(31);
    expect(monthCells("2026-12-15", 7).findIndex((c) => c === "2026-12-01")).toBe(2);
  });
  it("needs no leading cell when the month starts on the first day of the week", () => {
    expect(monthCells("2026-06-10", 1)[0]).toBe("2026-06-01"); // 1 June 2026 is a Monday
  });
});

describe("whole months and years", () => {
  it("has the months of a year, also of a leap year", () => {
    const months = yearMonths("2028-05-20");
    expect(months).toHaveLength(12);
    expect([months[0], months[1], months[11]]).toEqual([
      { from: "2028-01-01", to: "2028-01-31" },
      { from: "2028-02-01", to: "2028-02-29" },
      { from: "2028-12-01", to: "2028-12-31" },
    ]);
    expect(yearRange("2028-05-20")).toEqual({ from: "2028-01-01", to: "2028-12-31" });
  });
  it("has twelve years up to this one, then the twelve before them", () => {
    const ends = (date: string) => {
      const years = twelveYears(date, "2026-12-12");
      expect(years).toHaveLength(12);
      return [years[0].from, years[11].to];
    };
    expect(ends("2026-01-01")).toEqual(["2015-01-01", "2026-12-31"]);
    expect(ends("2015-06-30")).toEqual(["2015-01-01", "2026-12-31"]);
    expect(ends("2014-12-31")).toEqual(["2003-01-01", "2014-12-31"]);
  });
});

describe("ranges of days", () => {
  it("shows yesterday, the day and tomorrow", () => {
    expect(threeDays("2027-01-01")).toEqual(["2026-12-31", "2027-01-01", "2027-01-02"]);
  });
  it("names the months once, or both when the days cross into the next month", () => {
    expect(vi.dates.range("2026-12-07", "2026-12-13")).toBe("7 – 13 tháng 12, 2026");
    expect(vi.dates.range("2026-12-28", "2027-01-03")).toBe("28 tháng 12 – 3 tháng 1, 2027");
  });
  it("fills the small month with whole weeks", () => {
    const weeks = monthWeeks("2026-12-12", 1);
    expect([weeks.length, weeks[0], weeks.at(-1)]).toEqual([35, "2026-11-30", "2027-01-03"]);
    // 1 February 2027 is a Monday and the month has 28 days: exactly four weeks.
    expect(monthWeeks("2027-02-10", 1)).toHaveLength(28);
  });
});

describe("taskDay", () => {
  it("keeps an all-day task on its due day", () => {
    expect(taskDay(task({ dueDate: "2026-12-20" }), "Asia/Shanghai")).toBe("2026-12-20");
  });
  it("moves a timed task by the viewer's zone (partner view)", () => {
    // 23:30 on the 20th in Saigon (UTC+7) is 00:30 on the 21st in Hangzhou (UTC+8).
    const t = task({ dueDate: "2026-12-20", isAllDay: false, startAt: "2026-12-20T16:30:00.000Z", endAt: "2026-12-20T17:30:00.000Z" });
    expect(taskDay(t, "Asia/Saigon")).toBe("2026-12-20");
    expect(taskDay(t, "Asia/Shanghai")).toBe("2026-12-21");
  });
});

describe("bucketByDay", () => {
  it("groups by day inside the range, all-day first, then by start time", () => {
    const list = [
      task({ title: "b", isAllDay: false, startAt: "2026-12-12T03:00:00.000Z", endAt: "2026-12-12T04:00:00.000Z" }),
      task({ title: "a", isAllDay: false, startAt: "2026-12-12T01:00:00.000Z", endAt: "2026-12-12T02:00:00.000Z" }),
      task({ title: "all", isAllDay: true }),
      task({ title: "outside", dueDate: "2026-11-30" }),
    ];
    const days = bucketByDay(list, "Asia/Saigon", "2026-12-01", "2026-12-31");
    expect(days["2026-12-12"].map((t) => t.title)).toEqual(["all", "a", "b"]);
    expect(Object.keys(days)).toEqual(["2026-12-12"]);
  });
});

describe("dayBlocks", () => {
  const at = (hhmm: string, day = "2026-12-12") => `${day}T${hhmm}:00.000Z`; // zone Asia/Saigon is +7
  it("places a task by its start and end in the viewer's zone", () => {
    const t = task({ isAllDay: false, startAt: at("02:00"), endAt: at("04:00") }); // 09:00–11:00 local
    const blocks = dayBlocks([t], "2026-12-12", "Asia/Saigon");
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ startMin: 540, endMin: 660, lane: 0, lanes: 1 });
    expect(hourRange(blocks, 6, 23)).toEqual({ fromHour: 6, toHour: 23 });
  });
  it("shares the width between overlapping tasks and frees it afterwards", () => {
    const a = task({ title: "a", isAllDay: false, startAt: at("02:00"), endAt: at("04:00") });
    const b = task({ title: "b", isAllDay: false, startAt: at("03:00"), endAt: at("05:00") });
    const c = task({ title: "c", isAllDay: false, startAt: at("07:00"), endAt: at("08:00") });
    const blocks = dayBlocks([a, b, c], "2026-12-12", "Asia/Saigon");
    const by = (title: string) => blocks.find((x) => x.task.title === title)!;
    expect([by("a").lane, by("a").lanes]).toEqual([0, 2]);
    expect([by("b").lane, by("b").lanes]).toEqual([1, 2]);
    expect([by("c").lane, by("c").lanes]).toEqual([0, 1]);
  });
  it("cuts a task that crosses midnight at the edge of the day and widens the hours", () => {
    const t = task({ isAllDay: false, startAt: at("16:00"), endAt: at("20:00") }); // 23:00 on the 12th → 03:00 on the 13th, local
    const [first] = dayBlocks([t], "2026-12-12", "Asia/Saigon");
    expect([first.startMin, first.endMin]).toEqual([1380, 1440]);
    const next = dayBlocks([t], "2026-12-13", "Asia/Saigon");
    expect([next[0].startMin, next[0].endMin]).toEqual([0, 180]);
    expect(hourRange([first, ...next], 6, 22)).toEqual({ fromHour: 0, toHour: 24 });
  });
  it("gives a very short task a readable height and ignores all-day tasks", () => {
    const short = task({ isAllDay: false, startAt: at("02:00"), endAt: at("02:05") });
    const allDay = task({ isAllDay: true });
    const blocks = dayBlocks([short, allDay], "2026-12-12", "Asia/Saigon");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].endMin - blocks[0].startMin).toBe(30);
  });
  it("shares the width of tasks that are too close for the height each needs", () => {
    const first = task({ title: "a", isAllDay: false, startAt: at("02:00"), endAt: at("02:15") });
    const second = task({ title: "b", isAllDay: false, startAt: at("02:30"), endAt: at("04:00") });
    expect(dayBlocks([first, second], "2026-12-12", "Asia/Saigon").map((b) => b.lanes)).toEqual([1, 1]);
    const blocks = dayBlocks([first, second], "2026-12-12", "Asia/Saigon", 60);
    expect(blocks.map((b) => [b.startMin, b.endMin, b.lane, b.lanes])).toEqual([
      [540, 600, 0, 2],
      [570, 660, 1, 2],
    ]);
  });
});
