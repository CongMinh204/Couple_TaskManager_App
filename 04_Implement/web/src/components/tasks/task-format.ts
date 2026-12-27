import type { Texts } from "@/i18n/vi";
import type { RecurrenceRule, TaskDto } from "@/server/dtos/task";

/** HH:mm of an instant in a zone. */
export function clock(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(
    new Date(iso),
  );
}

/** "09:00–11:00" in the viewer's zone, or "Cả ngày" (SC-04 field 2). */
export function timeRange(t: Texts, task: TaskDto, viewerTimeZone: string): string {
  if (task.isAllDay || !task.startAt || !task.endAt) return t.tasks.allDay;
  return `${clock(task.startAt, viewerTimeZone)}–${clock(task.endAt, viewerTimeZone)}`;
}

export function leadLabel({ tasks, time }: Texts, lead: number | null): string {
  return tasks.leads[(lead ?? "none") as keyof typeof tasks.leads] ?? time.minutes(lead ?? 0);
}

/** When an all-day task reminds: on its day, or a day before. A lead in minutes, from when it had a time, means its day. */
export const allDayLead = (lead: number | null): number | null => (lead === null || lead === 1440 ? lead : 0);

/** "15 phút", and of an all-day task "Đúng ngày, 09:00": `time` is the hour in the settings of its owner. */
export function reminderLabel(t: Texts, { isAllDay, leadMinutes }: Pick<TaskDto, "isAllDay" | "leadMinutes">, time?: string): string {
  const lead = isAllDay ? allDayLead(leadMinutes) : null;
  if (lead === null) return leadLabel(t, leadMinutes);
  return lead ? t.tasks.remindedDayBefore(time) : t.tasks.remindedOnDay(time);
}

/** "Hằng tháng · đến 31/12/2027", "Hằng ngày · 10 lần", "Không lặp". */
export function repeatLabel({ tasks, dates }: Texts, rule: RecurrenceRule | null): string {
  if (!rule) return tasks.repeats.none;
  const end = rule.endDate ? tasks.until(dates.numeric(rule.endDate)) : rule.count ? tasks.times(rule.count) : undefined;
  return [tasks.repeats[rule.type], end].filter(Boolean).join(" · ");
}

/** "50 phút", "1 giờ 5 phút". */
export const focusLabel = (t: Texts, seconds: number): string => t.time.long(Math.round(seconds / 60));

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
