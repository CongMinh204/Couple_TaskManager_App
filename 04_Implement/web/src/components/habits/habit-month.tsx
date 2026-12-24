import { longDate } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { addDays, addMonths, monthCells, monthTitle, weekdayHeaders } from "@/lib/calendar";
import { isDue, streakStart } from "@/lib/habits";
import type { HabitDto, HabitLogDto } from "@/server/dtos/habit";
import type { HabitColor } from "@/shared/habit-schema";
import { HABIT_FILL, HABIT_ON, HABIT_PALE } from "./habit-colors";
import { TodayRow } from "./habit-today";

/** A done day, of the current streak or an earlier one. The neutral colour is nearly that of the card: it gets a line. */
const doneLook = (color: HabitColor, current: boolean) =>
  color === "muted"
    ? `bg-track text-ink border ${current ? "border-ink" : "border-ink-muted"}`
    : current
      ? `${HABIT_FILL[color]} ${HABIT_ON[color]}`
      : `${HABIT_PALE[color]} text-ink`;

/**
 * SC-11 fields 3 and 4: the days of a month. Days that were done one after the other are one piece, in the full colour
 * of the habit for the streak that goes on; the weekdays it is not meant for have no background. `onCheck` makes the
 * days from the start date to yesterday buttons (UC-30): one that is not done gets the checks it misses, a done one
 * loses its own. Today has its own row (UC-28).
 */
export function HabitMonth({
  habit,
  logs,
  month,
  today,
  weekStart,
  onMonth,
  onCheck,
  className = "",
}: {
  habit: HabitDto;
  logs: HabitLogDto[];
  /** yyyy-MM */
  month: string;
  today: string;
  weekStart: number;
  onMonth: (month: string) => void;
  onCheck?: (date: string, delta: number) => void;
  className?: string;
}) {
  const first = `${month}-01`;
  const counts = new Map(logs.map((l) => [l.date, l.count]));
  const since = streakStart(habit, today);
  const isPassed = (date: string) => date >= habit.startDate && date <= today;
  const isDone = (date: string) => isPassed(date) && (counts.get(date) ?? 0) >= habit.dailyTarget;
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
      className={`flex min-w-0 flex-col gap-2.5 rounded-[10px] border border-hairline bg-surface p-3 min-[880px]:p-4 ${className}`}
    >
      <div className="flex items-center gap-0.5">
        {step("Tháng trước", "back", -1, month <= habit.startDate.slice(0, 7))}
        <b aria-live="polite" className="flex-1 text-center">
          {monthTitle(first)}
        </b>
        {step("Tháng sau", "chevron", 1, month >= today.slice(0, 7))}
      </div>
      <div className="-mx-[2.5px] grid grid-cols-7 gap-y-[5px] text-center min-[880px]:-mx-[3px] min-[880px]:flex-1 min-[880px]:auto-rows-[minmax(36px,1fr)] min-[880px]:grid-rows-[auto] min-[880px]:gap-y-1.5">
        {weekdayHeaders(weekStart).map((h) => (
          <span key={h} className="text-[11px] font-semibold text-ink-muted">
            {h}
          </span>
        ))}
        {monthCells(first, weekStart).map((date, i) => {
          if (!date) return <span key={i} />;
          const done = isDone(date);
          const [before, after] = [-1, 1].map((by) => done && isDone(addDays(date, by)));
          const look = `relative grid h-[42px] place-items-center text-[12px] focus-visible:z-10 min-[880px]:h-auto ${
            before ? "border-l-0" : "ml-[2.5px] rounded-l-[10px] min-[880px]:ml-[3px]"
          } ${after ? "border-r-0" : "mr-[2.5px] rounded-r-[10px] min-[880px]:mr-[3px]"} ${
            done
              ? `font-bold ${doneLook(habit.color, date >= since)}`
              : `font-medium ${!isPassed(date) ? "bg-sidebar opacity-45" : isDue(habit, date) ? "bg-sidebar" : "text-ink-muted"}`
          }`;
          const day = Number(date.slice(8));
          if (date === today) {
            const ring = done && habit.color === "ink" ? "shadow-[inset_0_0_0_2px_var(--paper)]" : "shadow-[inset_0_0_0_2px_var(--ink)]";
            return (
              <span key={date} aria-current="date" className={look}>
                {day}
                <span className={`absolute inset-0 rounded-[10px] ${ring}`} />
              </span>
            );
          }
          return onCheck && isPassed(date) ? (
            <button
              key={date}
              type="button"
              aria-label={longDate(date)}
              aria-pressed={done}
              onClick={() => onCheck(date, done ? -counts.get(date)! : habit.dailyTarget - (counts.get(date) ?? 0))}
              className={look}
            >
              {day}
            </button>
          ) : (
            <span key={date} className={look}>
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
