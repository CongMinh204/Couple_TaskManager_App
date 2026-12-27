import { useRef } from "react";
import { Icon } from "@/components/ui/icons";
import { useChange } from "@/hooks/use-motion";
import { useTexts } from "@/i18n/use-texts";
import { addDays, addMonths, monthCells, weekdayHeaders } from "@/lib/calendar";
import { isDue, streakStart } from "@/lib/habits";
import { leave, move, placeOf } from "@/lib/motion";
import type { HabitDto, HabitLogDto } from "@/server/dtos/habit";
import type { HabitColor } from "@/shared/habit-schema";
import { HABIT_FILL, HABIT_ON, HABIT_PALE, HABIT_RING } from "./habit-colors";
import { TodayRow } from "./habit-today";

/** Those of the candy canes in the list, weaker and away from the colour of the number: it stays easy to read. */
const STRIPES = "noel:candy noel:[--stripe:oklch(from_currentColor_calc(1.2-l)_0_0/0.15)]";

/** A done day, of the current streak or an earlier one. The neutral colour is nearly that of the card: it gets a line. */
const doneLook = (color: HabitColor, current: boolean) =>
  color === "muted"
    ? `bg-track text-ink border ${current ? "border-ink" : "border-ink-muted"}`
    : current
      ? `${HABIT_FILL[color]} ${HABIT_ON[color]} ${color === "ink" ? "" : STRIPES}`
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
  const t = useTexts();
  const first = `${month}-01`;
  const counts = new Map(logs.map((l) => [l.date, l.count]));
  const since = streakStart(habit, today);
  const isPassed = (date: string) => date >= habit.startDate && date <= today;
  const isDone = (date: string) => isPassed(date) && (counts.get(date) ?? 0) >= habit.dailyTarget;

  const days = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  /** The days of this month leave to the one side, and those of the next one come from the other. */
  function go(by: number) {
    const grid = days.current!;
    leave(grid.cloneNode(true) as HTMLElement, grid.parentElement!, placeOf(grid), `translateX(${-28 * by}px)`, 180);
    height.current = grid.offsetHeight;
    onMonth(addMonths(first, by).slice(0, 7));
  }
  useChange(month, (was) => {
    const grid = days.current!;
    const from = { opacity: 0, transform: `translateX(${month > was ? 28 : -28}px)` };
    move(grid, [from, { opacity: 1, transform: "none" }], { duration: 420, delay: 60 });
    // Four, five or six weeks.
    const heights = [height.current, grid.offsetHeight].map((px) => ({ height: `${px}px`, overflow: "clip" }));
    if (heights[0].height !== heights[1].height) move(grid, heights, { duration: 420 });
  });
  const step = (label: string, icon: "back" | "chevron", by: number, off: boolean) => (
    <button
      type="button"
      aria-label={label}
      disabled={off}
      onClick={() => go(by)}
      // 40px to press around the 20px of the icon.
      className="-m-2.5 grid size-10 place-items-center disabled:opacity-30"
    >
      <Icon name={icon} />
    </button>
  );

  return (
    <section
      aria-label={t.habits.month}
      className={`relative flex min-w-0 flex-col gap-2.5 overflow-x-clip rounded-[10px] border border-hairline bg-surface p-3 min-[880px]:p-4 ${className}`}
    >
      <div className="flex items-center gap-0.5">
        {step(t.dates.previousMonth, "back", -1, month <= habit.startDate.slice(0, 7))}
        <b aria-live="polite" className="flex-1 text-center">
          <span key={month} className="animate-[appear_300ms_ease-out]">
            {t.dates.month(first)}
          </span>
        </b>
        {step(t.dates.nextMonth, "chevron", 1, month >= today.slice(0, 7))}
      </div>
      <div className="-mx-[2.5px] flex flex-col gap-[5px] text-center min-[880px]:-mx-[3px] min-[880px]:flex-1 min-[880px]:gap-1.5">
        <div className="grid grid-cols-7 text-[11px] font-semibold text-ink-muted">
          {weekdayHeaders(weekStart, t.dates.weekdays).map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
        <div ref={days} data-changes="" className="@container grid grid-cols-7 gap-y-[5px] [--side:2.5px] min-[880px]:flex-1 min-[880px]:auto-rows-[minmax(36px,1fr)] min-[880px]:gap-y-1.5 min-[880px]:[--side:3px]">
          {monthCells(first, weekStart).map((date, i) => {
            if (!date) return <span key={i} />;
            const done = isDone(date);
            const [before, after] = [-1, 1].map((by) => done && isDone(addDays(date, by)));
            // A day that goes on reaches under the next one: at fractions of a pixel a line would be seen between them.
            const look = `relative grid h-[42px] place-items-center text-[12px] transition-[margin,border-radius,background-color,color,opacity] duration-300 ease-(--ease) focus-visible:z-10 min-[880px]:h-auto ${
              before ? "border-l-0" : "ml-(--side) rounded-l-[10px]"
            } ${after ? "-mr-px border-r-0" : "mr-(--side) rounded-r-[10px]"} ${
              done
                ? `font-bold ${doneLook(habit.color, date >= since)}`
                : `font-medium ${!isPassed(date) ? "bg-sidebar opacity-45" : isDue(habit, date) ? "bg-sidebar" : "text-ink-muted"}`
            }`;
            // The stripes run on from day to day.
            const style = { backgroundPositionX: `calc(${i % 7} * -100cqw / 7${before ? "" : " - var(--side)"})` };
            const day = Number(date.slice(8));
            if (date === today) {
              const ring = done ? HABIT_RING[habit.color] : "shadow-[inset_0_0_0_2px_var(--ink)]";
              return (
                <span key={date} aria-current="date" style={style} className={look}>
                  {day}
                  <span className={`absolute inset-0 rounded-[10px] ${ring}`} />
                </span>
              );
            }
            return onCheck && isPassed(date) ? (
              <button
                key={date}
                type="button"
                aria-label={t.dates.long(date)}
                aria-pressed={done}
                onClick={() => onCheck(date, done ? -counts.get(date)! : habit.dailyTarget - (counts.get(date) ?? 0))}
                style={style}
                className={look}
              >
                {day}
              </button>
            ) : (
              <span key={date} style={style} className={look}>
                {day}
              </span>
            );
          })}
        </div>
      </div>
      {onCheck && <p className="text-[12px] text-ink-muted">{t.habits.fillIn}</p>}
      {onCheck && habit.startDate <= today && <TodayRow habit={habit} today={today} onCheck={(delta) => onCheck(today, delta)} />}
    </section>
  );
}
