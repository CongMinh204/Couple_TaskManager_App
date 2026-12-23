import { z } from "zod";

const WEEKDAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

/** Parts of an instant as seen in an IANA time zone. */
export function zonedParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { year: Number(get("year")), month: Number(get("month")), day: Number(get("day")), weekday };
}

/** "Thứ Bảy, 12 tháng 12" (mockup header of Hôm nay). */
export function formatLongDate(date: Date, timeZone: string): string {
  const { month, day, weekday } = zonedParts(date, timeZone);
  return `${WEEKDAYS[weekday]}, ${day} tháng ${month}`;
}

/** "UTC+7", "UTC+5:30", "UTC" for a time zone at a given instant. */
export function utcOffsetLabel(timeZone: string, at: Date = new Date()): string {
  const name =
    new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortOffset" })
      .formatToParts(at)
      .find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  return name.replace("GMT", "UTC");
}

/** A yyyy-MM-dd search parameter; undefined when it is missing or not a real date. */
export function dateParam(value: string | string[] | null | undefined): string | undefined {
  return z.iso.date().safeParse(value).data;
}
