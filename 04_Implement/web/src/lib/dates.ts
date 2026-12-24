import { z } from "zod";

const WEEKDAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

const FORMATS = {
  day: { year: "numeric", month: "numeric", day: "numeric", weekday: "short" },
  time: { year: "numeric", month: "numeric", day: "numeric", hourCycle: "h23", hour: "numeric", minute: "numeric", second: "numeric" },
} as const;
const formatters = new Map<string, Intl.DateTimeFormat>();

/** Kept for the next instant: making a formatter takes far longer than using it, and there are few time zones. */
function formatterFor(timeZone: string, format: keyof typeof FORMATS): Intl.DateTimeFormat {
  const key = `${format} ${timeZone}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", { timeZone, ...FORMATS[format] });
    formatters.set(key, formatter);
  }
  return formatter;
}

/** Parts of an instant as seen in an IANA time zone. */
export function zonedParts(date: Date, timeZone: string) {
  const parts = formatterFor(timeZone, "day").formatToParts(date);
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

/** How far the clocks of a time zone are ahead of UTC at an instant, in ms. */
function zoneOffset(at: number, timeZone: string): number {
  const parts = formatterFor(timeZone, "time").formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - Math.floor(at / 1000) * 1000;
}

/** The instant at which a day (yyyy-MM-dd) begins in a time zone. */
export function startOfDay(date: string, timeZone: string): Date {
  const utc = Date.parse(`${date}T00:00:00Z`);
  // Twice: the clocks may change between the first guess and the beginning of the day.
  const guess = utc - zoneOffset(utc, timeZone);
  return new Date(utc - zoneOffset(guess, timeZone));
}

/** A yyyy-MM-dd search parameter; undefined when it is missing or not a real date. */
export function dateParam(value: string | string[] | null | undefined): string | undefined {
  return z.iso.date().safeParse(value).data;
}
