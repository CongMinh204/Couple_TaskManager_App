import type { Priority, RecurrenceRule, TaskDto } from "@/server/dtos/task";
import { LEAD_LABELS } from "@/components/settings/settings-options";

export const PRIORITY_LABELS: Record<Priority, string> = { high: "Cao", medium: "Vừa", low: "Thấp" };
export const REPEAT_LABELS = { daily: "Hằng ngày", weekly: "Hằng tuần", monthly: "Hằng tháng" } as const;
const SHORT_WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const LONG_WEEKDAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

function parts(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return { y, m, d, weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
}

/** "10/12" */
export function dayMonth(date: string): string {
  const { m, d } = parts(date);
  return `${d}/${m}`;
}

/** "T5, 10/12" */
export function shortDate(date: string): string {
  return `${SHORT_WEEKDAYS[parts(date).weekday]}, ${dayMonth(date)}`;
}

/** "Thứ Bảy, 12 tháng 12" */
export function longDate(date: string): string {
  const { m, d, weekday } = parts(date);
  return `${LONG_WEEKDAYS[weekday]}, ${d} tháng ${m}`;
}

/** "13/12/2026" */
export function numericDate(date: string): string {
  const { y, m, d } = parts(date);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}

/** HH:mm of an instant in a zone. */
export function clock(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(
    new Date(iso),
  );
}

/** "09:00–11:00" in the viewer's zone, or "Cả ngày" (SC-04 field 2). */
export function timeRange(task: TaskDto, viewerTimeZone: string): string {
  if (task.isAllDay || !task.startAt || !task.endAt) return "Cả ngày";
  return `${clock(task.startAt, viewerTimeZone)}–${clock(task.endAt, viewerTimeZone)}`;
}

export function leadLabel(lead: number | null): string {
  return lead === null ? "Không nhắc" : LEAD_LABELS[lead as keyof typeof LEAD_LABELS] ?? `${lead} phút`;
}

/** "Hằng tháng · đến 31/12/2027", "Hằng ngày · 10 lần", "Không lặp". */
export function repeatLabel(rule: RecurrenceRule | null): string {
  if (!rule) return "Không lặp";
  const end = rule.endDate ? ` · đến ${numericDate(rule.endDate)}` : rule.count ? ` · ${rule.count} lần` : "";
  return REPEAT_LABELS[rule.type] + end;
}

/** "50 phút", "1 giờ 5 phút". */
export function focusLabel(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} phút`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} giờ ${m} phút` : `${h} giờ`;
}

/** Label colour keys (BR-06) to the colours of the current palette. */
export function labelColor(key: string): string {
  const map: Record<string, string> = {
    accent: "var(--accent)",
    "accent-2": "var(--accent-2)",
    ink: "var(--ink)",
    muted: "var(--track)",
    orange: "var(--label-orange)",
    pink: "var(--label-pink)",
    purple: "var(--label-purple)",
    blue: "var(--label-blue)",
    green: "var(--label-green)",
    brown: "var(--label-brown)",
  };
  return map[key] ?? "var(--ink-muted)";
}

/** For something small, like the tag icon: the pale "muted" fill would not show (mockup #895F30). */
export function labelStroke(key: string): string {
  return key === "muted" ? "var(--ink-muted)" : labelColor(key);
}
