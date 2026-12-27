import { describe, expect, it } from "vitest";
import { vi } from "@/i18n/vi";
import { allDayLead, reminderLabel } from "./task-format";

describe("the reminder of a task", () => {
  const of = (isAllDay: boolean, leadMinutes: number | null, time?: string) => reminderLabel(vi, { isAllDay, leadMinutes }, time);

  it("is counted from its start", () => {
    expect([null, 0, 15, 60, 1440].map((lead) => of(false, lead, "09:00"))).toEqual(["Không nhắc", "Đúng giờ", "15 phút", "1 giờ", "1 ngày"]);
  });

  it("is at the hour of Settings without one, also when the lead is from when it had a start", () => {
    expect([null, 0, 15, 1440].map((lead) => of(true, lead, "09:00"))).toEqual(["Không nhắc", "Đúng ngày, 09:00", "Đúng ngày, 09:00", "Trước 1 ngày, 09:00"]);
  });

  it("tells the partner the day alone", () => expect([of(true, 0), of(true, 1440)]).toEqual(["Đúng ngày", "Trước 1 ngày"]));

  it("means the same for an all-day task as on the server", () => {
    expect([null, 0, 5, 60, 1440].map(allDayLead)).toEqual([null, 0, 0, 0, 1440]);
  });
});
