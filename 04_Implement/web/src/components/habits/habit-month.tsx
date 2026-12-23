import { longDate } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { addMonths, monthCells, monthTitle, weekdayHeaders } from "@/lib/calendar";
import { isDue } from "@/lib/habits";
import type { HabitDto, HabitLogDto } from "@/server/dtos/habit";
import type { HabitColor } from "@/shared/habit-schema";
import { HABIT_FILL } from "./habit-tile";
import { TodayRow } from "./habit-today";

/** The ring of today, also seen on a day filled with ink; and a line around done days that are nearly as light as the card. */
const edge = (isToday: boolean, done: boolean, color: HabitColor) =>
  isToday
    ? done && color === "ink"
      ? "shadow-[inset_0_0_0_2px_var(--ink),inset_0_0_0_4px_var(--paper)]"
      : "shadow-[inset_0_0_0_2px_var(--ink)]"
    : done && color === "muted"
      ? "shadow-[inset_0_0_0_1px_var(--ink)]"
      : "";

/**
 * SC-11 fields 3 and 4: the done days of a month in the colour of the habit, and the weekdays it is not meant for
 * without a background. `onCheck` makes the days from the start date to yesterday buttons (UC-30): one that is not
 * done gets the checks it misses, a done one loses its own. Today has its own row (UC-28).
 */
export function HabitMonth({
  habit,
  logs,
  month,
  today,
  weekStart,
  onMonth,
  onCheck,
}: {
  habit: HabitDto;
  logs: HabitLogDto[];
  /** yyyy-MM */
  month: string;
  today: string;
  weekStart: number;
  onMonth: (month: string) => void;
  onCheck?: (date: string, delta: number) => void;
}) {
  const first = `${month}-01`;
  const counts = new Map(logs.map((l) => [l.date, l.count]));
  const step = (label: string, icon: "back" | "chevron", by: number, off: boolean) => (
    <button
      type="button"
      aria-label={label}
      disabled={off}
      onClick={() => onMonth(addMonths(first, by).slice(0, 7))}
      // 40px to press around the 20px of the icon.
      className="-m-2.5 grid size-10 place-items-center disabled:opacity-30"
    >
      <Icon name={icon} />
    </button>
  );

  return (
    <section
      aria-label="Lịch của thói quen"
      className="flex min-w-0 flex-col gap-2.5 rounded-[10px] border border-hairline bg-surface p-3 min-[880px]:flex-[1_1_360px] min-[880px]:p-4"
    >
      <div className="flex items-center gap-0.5">
        {step("Tháng trước", "back", -1, month <= habit.startDate.slice(0, 7))}
        <b aria-live="polite" className="flex-1 text-center">
          {monthTitle(first)}
        </b>
        {step("Tháng sau", "chevron", 1, month >= today.slice(0, 7))}
      </div>
      <div className="grid grid-cols-7 gap-[5px] text-center min-[880px]:gap-1.5 wide:flex-1 wide:auto-rows-fr wide:grid-rows-[auto]">
        {weekdayHeaders(weekStart).map((h) => (
          <span key={h} className="text-[11px] font-semibold text-ink-muted">
            {h}
          </span>
        ))}
        {monthCells(first, weekStart).map((date, i) => {
          if (!date) return <span key={i} />;
          const count = counts.get(date) ?? 0;
          const passed = date >= habit.startDate && date <= today;
          const done = passed && count >= habit.dailyTarget;
          const look = `grid aspect-square place-items-center rounded-lg text-[12px] wide:aspect-auto wide:min-h-9 ${
            done
              ? `font-bold ${HABIT_FILL[habit.color]}`
              : `font-medium ${!passed ? "bg-sidebar opacity-45" : isDue(habit, date) ? "bg-sidebar" : "text-ink-muted"}`
          } ${edge(date === today, done, habit.color)}`;
          const day = Number(date.slice(8));
          return onCheck && passed && date < today ? (
            <button
              key={date}
              type="button"
              aria-label={longDate(date)}
              aria-pressed={done}
              onClick={() => onCheck(date, done ? -count : habit.dailyTarget - count)}
              className={look}
            >
              {day}
            </button>
          ) : (
            <span key={date} aria-current={date === today ? "date" : undefined} className={look}>
              {day}
            </span>
          );
        })}
      </div>
      {onCheck && <p className="text-[12px] text-ink-muted">Chạm vào ngày đã qua để bổ sung.</p>}
      {onCheck && habit.startDate <= today && <TodayRow habit={habit} today={today} onCheck={(delta) => onCheck(today, delta)} />}
    </section>
  );
}
