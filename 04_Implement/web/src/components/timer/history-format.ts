import { longDate, REPEAT_LABELS } from "@/components/tasks/task-format";
import { monthTitle, rangeTitle } from "@/lib/calendar";
import { NO_TASK, PRIVATE, type FocusShare } from "@/lib/focus-history";
import { hoursMinutes } from "@/lib/timer";
import type { HistoryPeriod } from "@/server/dtos/timer";

export const PERIOD_WORD: Record<HistoryPeriod, string> = { day: "ngày", week: "tuần", month: "tháng" };

/** "Thứ Sáu, 11 tháng 12", "7 – 13 tháng 12, 2026", "Tháng 12, 2026". */
export function periodTitle(period: HistoryPeriod, { from, to }: { from: string; to: string }): string {
  return period === "day" ? longDate(from) : period === "week" ? rangeTitle(from, to) : monthTitle(from);
}

/** "25 phút", "1g 40p". */
export function minutesText(minutes: number): string {
  return minutes < 60 ? `${minutes} phút` : hoursMinutes(minutes);
}

export function shareTitle({ key, task }: { key: string; task: { title: string } | null }): string {
  return task?.title ?? { [PRIVATE]: "Việc riêng tư", [NO_TASK]: "Không gắn việc" }[key] ?? "";
}

/** "Lặp lại hằng ngày"; nothing for a task that does not repeat. */
export function repeatText({ task }: Pick<FocusShare, "task">): string | null {
  return task?.repeat ? `Lặp lại ${REPEAT_LABELS[task.repeat].toLowerCase()}` : null;
}
