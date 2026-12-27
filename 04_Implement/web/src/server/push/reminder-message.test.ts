import { describe, expect, it } from "vitest";
import { LANGUAGE_KEYS } from "@/i18n/languages";
import { textsOf } from "@/i18n/texts";
import { reminderMessage, type DueReminder } from "./reminder-message";

const [vi, en, de] = await Promise.all(LANGUAGE_KEYS.map(textsOf));

const due = (it: Partial<DueReminder>): DueReminder => ({
  id: "a1",
  remind_at: "2027-01-05T06:45:00+00:00",
  day: "2027-01-05",
  starts_at: null,
  language: "vi",
  devices: [],
  task: null,
  habit: null,
  session: null,
  ...it,
});
const task = (lead_minutes: number, starts_at: string | null, is_private = false) =>
  due({ starts_at, task: { title: "Họp nhóm", is_private, lead_minutes } });
const lines = (it: DueReminder, t = vi) => {
  const { title, body } = reminderMessage(t, it);
  return body ? [title, body] : [title];
};

describe("a task", () => {
  it("says when it starts", () => {
    expect(lines(task(15, "14:00"))).toEqual(["Sắp tới: Họp nhóm", "Lúc 14:00"]);
    expect(lines(task(0, "14:00"))).toEqual(["Đến giờ: Họp nhóm", "Lúc 14:00"]);
    expect(lines(task(1440, "14:00"))).toEqual(["Ngày mai: Họp nhóm", "Lúc 14:00"]);
  });

  it("of a whole day says which day", () => {
    expect(lines(task(0, null))).toEqual(["Hôm nay: Họp nhóm", "Việc cả ngày"]);
    // The usual lead of tasks with a time, saved before an all-day task had choices of its own.
    expect(lines(task(15, null))).toEqual(["Hôm nay: Họp nhóm", "Việc cả ngày"]);
    expect(lines(task(1440, null))).toEqual(["Ngày mai: Họp nhóm", "Việc cả ngày"]);
  });

  it("keeps its name when it is private", () => {
    const all = [task(15, "18:00", true), task(1440, "18:00", true), task(0, null, true), task(1440, null, true)];
    expect(all.flatMap((it) => lines(it))).toEqual([
      "Bạn có một việc lúc 18:00",
      "Ngày mai bạn có một việc lúc 18:00",
      "Hôm nay bạn có một việc",
      "Ngày mai bạn có một việc",
    ]);
    for (const t of [vi, en, de]) for (const it of all) expect(JSON.stringify(reminderMessage(t, it))).not.toContain("Họp");
  });

  it("opens its details", () => expect(reminderMessage(vi, task(15, "14:00")).url).toBe("/tasks/a1"));
});

describe("a habit", () => {
  const habit = (daily_target: number, logs: Record<string, number>, unit: string | null = "ly") =>
    due({ habit: { name: "Uống nước", unit, weekdays: [1, 2, 3, 4, 5, 6, 7], daily_target, start_date: "2027-01-01", logs } });

  it("says how far today is and how long the streak", () => {
    expect(lines(habit(8, { "2027-01-03": 8, "2027-01-04": 9, "2027-01-05": 5 }))).toEqual(["Đến giờ: Uống nước", "5/8 ly · chuỗi 2 ngày"]);
    expect(lines(habit(8, { "2027-01-03": 8 }))).toEqual(["Đến giờ: Uống nước", "0/8 ly"]);
    expect(lines(habit(8, {}, null))).toEqual(["Đến giờ: Uống nước", "0/8"]);
  });

  it("done once a day has its streak only", () => {
    expect(lines(habit(1, { "2027-01-03": 1, "2027-01-04": 1 }))).toEqual(["Đến giờ: Uống nước", "Chuỗi 2 ngày"]);
    expect(lines(habit(1, {}))).toEqual(["Đến giờ: Uống nước"]);
  });

  it("opens the habits", () => expect(reminderMessage(vi, habit(1, {})).url).toBe("/habits"));
});

describe("a session", () => {
  const session = (session_type: "focus" | "custom" | "long_break", it: Partial<DueReminder> = {}) =>
    due({ day: null, session: { session_type, duration_minutes: 25 }, ...it });

  it("says that it is over", () => {
    expect(lines(session("focus", { task: { title: "Ôn tập", is_private: false, lead_minutes: null } }))).toEqual(["Hết giờ tập trung", "Ôn tập · 25 phút"]);
    expect(lines(session("custom"))).toEqual(["Hết giờ tập trung", "25 phút"]);
    expect(lines(session("long_break"))).toEqual(["Hết giờ nghỉ", "25 phút"]);
  });

  it("keeps the name of a private task", () =>
    expect(lines(session("focus", { task: { title: "Quà", is_private: true, lead_minutes: 0 } }))).toEqual(["Hết giờ tập trung", "25 phút"]));

  it("opens the timer", () => expect(reminderMessage(vi, session("focus")).url).toBe("/timer"));
});

it("speaks the language of its owner", () => {
  const habit = { name: "Lesen", unit: null, weekdays: [1, 2, 3, 4, 5, 6, 7], daily_target: 1, start_date: "2027-01-01", logs: { "2027-01-04": 1 } };
  const all = [task(15, "14:00"), task(1440, null), task(60, "18:00", true), due({ habit })];
  expect(all.map((it) => lines(it, en))).toEqual([
    ["Coming up: Họp nhóm", "At 14:00"],
    ["Tomorrow: Họp nhóm", "All day"],
    ["You have a task at 18:00"],
    ["Time for: Lesen", "1-day streak"],
  ]);
  expect(all.map((it) => lines(it, de))).toEqual([
    ["Gleich: Họp nhóm", "Um 14:00 Uhr"],
    ["Morgen: Họp nhóm", "Ganztägig"],
    ["Du hast um 18:00 Uhr eine Aufgabe"],
    ["Zeit für: Lesen", "Streak: 1 Tag"],
  ]);
});
