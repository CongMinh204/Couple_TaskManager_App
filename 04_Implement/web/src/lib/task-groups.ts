import type { Priority, TaskDto } from "@/server/dtos/task";
import { zonedParts } from "./dates";

const pad = (n: number) => String(n).padStart(2, "0");

/** The calendar day of an instant in a time zone, as yyyy-MM-dd. */
export function localDate(at: Date, timeZone: string): string {
  const { year, month, day } = zonedParts(at, timeZone);
  return `${year}-${pad(month)}-${pad(day)}`;
}

/**
 * BR-11: not-done tasks due before today are Overdue, tasks due today (done or not) are Today,
 * not-done tasks due later are Upcoming. `today` is the owner's day.
 */
export function groupTasks(tasks: TaskDto[], today: string) {
  const overdue = tasks.filter((t) => t.status === "todo" && t.dueDate < today);
  const todays = tasks.filter((t) => t.dueDate === today);
  const upcoming = tasks.filter((t) => t.status === "todo" && t.dueDate > today);
  return {
    overdue: sortTasks(overdue, "time"),
    today: sortTasks(todays, "time"),
    upcoming: sortTasks(upcoming, "time"),
    progress: { done: todays.filter((t) => t.status === "done").length, total: todays.length },
  };
}

export type SortMode = "time" | "priority";
const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function byTime(a: TaskDto, b: TaskDto): number {
  if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
  if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
  return (a.startAt ?? "").localeCompare(b.startAt ?? "") || a.title.localeCompare(b.title, "vi");
}

/** "Theo giờ": by day, all-day first, then start time. "Theo ưu tiên": Cao, Vừa, Thấp, then time. */
export function sortTasks(tasks: TaskDto[], mode: SortMode): TaskDto[] {
  return [...tasks].sort((a, b) =>
    mode === "priority" ? PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || byTime(a, b) : byTime(a, b),
  );
}

/** Where to divide groups of so many rows over two columns, as evenly as it goes: they stay whole and in their order. */
export function cutInTwo(rows: number[]): number {
  const sum = (part: number[]) => part.reduce((a, b) => a + b + 1, 0);
  let [at, height] = [1, Infinity];
  for (let i = 1; i < rows.length; i++) {
    const taller = Math.max(sum(rows.slice(0, i)), sum(rows.slice(i)));
    if (taller < height) [at, height] = [i, taller];
  }
  return at;
}
