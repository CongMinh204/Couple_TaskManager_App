import type { Texts } from "@/i18n/vi";
import { NO_TASK, PRIVATE, type FocusShare } from "@/lib/focus-history";
import type { HistoryPeriod } from "@/server/dtos/timer";

/** "Thứ Sáu, 11 tháng 12", "7 – 13 tháng 12, 2026", "Tháng 12, 2026". */
export function periodTitle({ dates }: Texts, period: HistoryPeriod, { from, to }: { from: string; to: string }): string {
  return period === "day" ? dates.long(from) : period === "week" ? dates.range(from, to) : dates.month(from);
}

/** "25 phút", "1g 40p". */
export const minutesText = ({ time }: Texts, minutes: number): string => (minutes < 60 ? time.minutes(minutes) : time.short(minutes));

export function shareTitle(t: Texts, { key, task }: { key: string; task: { title: string } | null }): string {
  return task?.title ?? { [PRIVATE]: t.couple.privateTask, [NO_TASK]: t.timer.noTask }[key] ?? "";
}

/** "Lặp lại hằng ngày"; nothing for a task that does not repeat. */
export const repeatText = (t: Texts, { task }: Pick<FocusShare, "task">): string | null => (task?.repeat ? t.history.repeats[task.repeat] : null);
