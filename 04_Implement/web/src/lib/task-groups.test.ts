import { describe, expect, it } from "vitest";
import type { TaskDto } from "@/server/dtos/task";
import { cutInTwo, groupTasks, localDate, sortTasks } from "./task-groups";

function task(over: Partial<TaskDto>): TaskDto {
  return {
    id: Math.random().toString(36).slice(2),
    ownerId: "u",
    title: "t",
    notes: null,
    dueDate: "2026-12-20",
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

describe("localDate", () => {
  const instant = new Date("2026-12-20T16:30:00Z");
  it("is still the 20th in UTC+7 before midnight", () => {
    expect(localDate(new Date("2026-12-20T16:59:00Z"), "Asia/Saigon")).toBe("2026-12-20");
  });
  it("is the 21st in UTC+7 after midnight", () => {
    expect(localDate(new Date("2026-12-20T17:00:00Z"), "Asia/Saigon")).toBe("2026-12-21");
  });
  it("differs between UTC+7 and UTC+8 at 23:30 Saigon time", () => {
    expect(localDate(instant, "Asia/Saigon")).toBe("2026-12-20");
    expect(localDate(instant, "Asia/Shanghai")).toBe("2026-12-21");
  });
});

describe("groupTasks (BR-11)", () => {
  const today = "2026-12-20";
  const tasks = [
    task({ title: "late", dueDate: "2026-12-18" }),
    task({ title: "late done", dueDate: "2026-12-18", status: "done" }),
    task({ title: "today", dueDate: today }),
    task({ title: "today done", dueDate: today, status: "done" }),
    task({ title: "next", dueDate: "2026-12-22" }),
  ];
  const g = groupTasks(tasks, today);
  it("keeps not-done tasks due before today in Overdue", () => {
    expect(g.overdue.map((t) => t.title)).toEqual(["late"]);
  });
  it("shows done and not-done tasks of today", () => {
    expect(g.today.map((t) => t.title).sort()).toEqual(["today", "today done"]);
    expect(g.progress).toEqual({ done: 1, total: 2 });
  });
  it("puts later tasks in Upcoming", () => {
    expect(g.upcoming.map((t) => t.title)).toEqual(["next"]);
  });
});

describe("sortTasks", () => {
  const a = task({ title: "a", isAllDay: false, startAt: "2026-12-20T02:00:00Z", priority: "low" });
  const b = task({ title: "b", isAllDay: true, priority: "medium" });
  const c = task({ title: "c", isAllDay: false, startAt: "2026-12-20T01:00:00Z", priority: "high" });
  it("by time puts all-day first, then start time", () => {
    expect(sortTasks([a, b, c], "time").map((t) => t.title)).toEqual(["b", "c", "a"]);
  });
  it("by priority puts Cao before Vừa before Thấp", () => {
    expect(sortTasks([a, b, c], "priority").map((t) => t.title)).toEqual(["c", "b", "a"]);
  });
});

describe("cutInTwo", () => {
  it("makes the columns as even as whole groups allow", () => {
    expect(cutInTwo([2, 2, 6])).toBe(2);
    expect(cutInTwo([1, 8, 2])).toBe(2);
    expect(cutInTwo([6, 1, 1])).toBe(1);
  });
  it("leaves no column empty", () => {
    expect(cutInTwo([0, 9])).toBe(1);
    expect(cutInTwo([30, 1, 0])).toBe(1);
  });
});
