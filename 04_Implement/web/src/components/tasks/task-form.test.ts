import { describe, expect, it } from "vitest";
import { createTaskSchema } from "@/shared/task-schema";
import { emptyForm, repeatChoices, toRequest } from "./task-form";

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
  it("keeps what the form does not show: sub-tasks and the end of a series", () => {
    const request = toRequest({
      ...form,
      repeat: "weekly",
      repeatEnd: "count",
      count: "10",
      subtasks: [{ id: "s", title: " Rau ", isDone: true }],
    });
    expect(request).toMatchObject({ recurrence: { type: "weekly", endDate: null, count: 10 }, subtasks: ["Rau"] });
  });
});

describe("repeatChoices", () => {
  it("offers what each mockup board shows", () => {
    expect(repeatChoices(true, "")).toEqual(["", "weekly"]);
    expect(repeatChoices(false, "")).toEqual(["", "daily", "weekly", "monthly"]);
  });
  it("keeps the choice an edited task already has", () => {
    expect(repeatChoices(true, "monthly")).toEqual(["", "weekly", "monthly"]);
  });
});
