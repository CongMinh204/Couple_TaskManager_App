import { describe, expect, it } from "vitest";
import { createTaskSchema } from "@/shared/task-schema";
import { emptyForm, endOn, toRequest } from "./task-form";

const TZ = "Asia/Saigon";
const at = (iso: string) => new Date(iso);

describe("emptyForm", () => {
  it("starts at the next full hour today", () => {
    const form = emptyForm("2026-12-12", 15, at("2026-12-12T13:20:00+07:00"), TZ);
    expect(form).toMatchObject({ isAllDay: false, startTime: "14:00", endTime: "15:00", lead: "15", priority: "medium" });
  });
  it("starts at 09:00 on another day", () => {
    const form = emptyForm("2026-12-13", null, at("2026-12-12T13:20:00+07:00"), TZ);
    expect(form).toMatchObject({ startTime: "09:00", endTime: "10:00", lead: "" });
  });
  it("stays within the day late in the evening", () => {
    const form = emptyForm("2026-12-12", 15, at("2026-12-12T23:30:00+07:00"), TZ);
    expect(form).toMatchObject({ startTime: "23:00", endTime: "23:59" });
  });
});

describe("toRequest", () => {
  const form = { ...emptyForm("2026-12-13", 15, at("2026-12-12T13:20:00+07:00"), TZ), title: "Đi chợ" };
  it("makes a valid request from the default form", () => {
    expect(createTaskSchema.safeParse(toRequest(form)).success).toBe(true);
  });
  it("sends no times for an all-day task", () => {
    expect(toRequest({ ...form, isAllDay: true })).toMatchObject({ startTime: null, endTime: null });
  });
  it("reminds of an all-day task on its day or the day before, or not", () => {
    const lead = (isAllDay: boolean, lead: string) => (toRequest({ ...form, isAllDay, lead }) as { leadMinutes: number | null }).leadMinutes;
    expect(["", "0", "15", "1440"].map((l) => lead(true, l))).toEqual([null, 0, 0, 1440]);
    expect(["", "0", "15", "1440"].map((l) => lead(false, l))).toEqual([null, 0, 15, 1440]);
  });
  it("sends the sub-tasks in their order, without the empty rows", () => {
    const rows = [" Rau ", "", "  ", "Thịt"].map((title, i) => ({ key: String(i), title, isDone: false }));
    expect(toRequest({ ...form, subtasks: rows })).toMatchObject({ subtasks: ["Rau", "Thịt"] });
  });
  it("sends the end of a series that is picked, and only that", () => {
    const weekly = { ...form, repeat: "weekly", endDate: "2027-01-31", count: "10" } as const;
    expect(toRequest({ ...weekly, repeatEnd: "never" })).toMatchObject({ recurrence: { endDate: null, count: null } });
    expect(toRequest({ ...weekly, repeatEnd: "date" })).toMatchObject({ recurrence: { endDate: "2027-01-31", count: null } });
    expect(toRequest({ ...weekly, repeatEnd: "count" })).toMatchObject({ recurrence: { endDate: null, count: 10 } });
  });
  it("takes an empty number of times for once, not for ever", () => {
    expect(toRequest({ ...form, repeat: "daily", repeatEnd: "count", count: "" })).toMatchObject({ recurrence: { count: 1 } });
  });
});

describe("endOn", () => {
  const form = emptyForm("2026-12-31", 15, at("2026-12-12T13:20:00+07:00"), TZ);
  it("begins with a day a month after the first one", () => {
    expect(endOn(form, "date")).toMatchObject({ repeatEnd: "date", endDate: "2027-01-31" });
    expect(endOn({ ...form, dueDate: "2027-01-31" }, "date").endDate).toBe("2027-02-28");
  });
  it("keeps the day that was picked", () => {
    expect(endOn({ ...form, endDate: "2027-06-01" }, "date").endDate).toBe("2027-06-01");
  });
});
