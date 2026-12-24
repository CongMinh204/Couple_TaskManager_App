"use client";

import { useCallback, useState } from "react";
import { dayMonth } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { addDays, weekdayLabel } from "@/lib/calendar";
import { CHAIN_DAYS, chainDays, streakStart, type ChainDay } from "@/lib/habits";
import type { HabitDto } from "@/server/dtos/habit";
import { HABIT_FILL, HABIT_ON, HABIT_PALE } from "./habit-colors";

const WEEK = 7;
/** Least width of a day beyond a week: on the boards 30 days have 912px, and 18 have 576px. */
const DAY_PX = 30.35;

/** As many days as an element has room for, a week or more, and the ref to put on it. */
function useDays() {
  const [days, setDays] = useState(0);
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const measure = () => setDays(Math.min(CHAIN_DAYS, Math.max(WEEK, Math.floor(el.clientWidth / DAY_PX))));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, days] as const;
}

/** The days over chains of the same width: weekdays for a week, else dates. */
export function ChainDates({ today, className }: { today: string; className: string }) {
  const [ref, count] = useDays();
  return (
    <span ref={ref} aria-hidden="true" className={`flex text-[11px] text-ink-muted ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const date = addDays(today, i + 1 - count);
        const day = Number(date.slice(8));
        return (
          <span key={date} className={`min-w-0 flex-1 text-center whitespace-nowrap ${date === today ? "font-bold text-ink" : ""}`}>
            {count === WEEK ? weekdayLabel(date) : i === 0 || day === 1 ? dayMonth(date) : day}
          </span>
        );
      })}
    </span>
  );
}

const THIN = "absolute top-1/2 h-1.5 -translate-y-1/2 border-y";

/** One day. A done one reaches to the edge where the run goes on; the days off within a run are a thin line. */
function Day({ day: { state, before, after }, look, tick }: { day: ChainDay; look: string; tick?: string }) {
  if (state === "miss") return <span className="size-[7px] rounded-full bg-outline" />;
  if (state === "wait") return <span className="size-(--band) rounded-full border-2 border-dashed border-ink" />;
  if (state === "rest") return before && after && <span className={`${THIN} inset-x-0 ${look}`} />;
  if (state === "none") return null;
  return (
    <>
      {before === "rest" && <span className={`${THIN} right-1/2 left-0 ${look}`} />}
      {after === "rest" && <span className={`${THIN} right-0 left-1/2 ${look}`} />}
      <span
        className={`absolute inset-y-0 border ${look} ${
          before === "done" ? "left-0 border-l-0" : "left-[calc(50%-var(--band)/2)] rounded-l-full"
        } ${after === "done" ? "right-0 border-r-0" : "right-[calc(50%-var(--band)/2)] rounded-r-full"}`}
      />
      {tick && <Icon name="check" strokeWidth={3} className={`relative size-[calc(var(--band)*0.62)] ${tick}`} />}
    </>
  );
}

export type ChainHabit = Pick<
  HabitDto,
  "color" | "weekdays" | "dailyTarget" | "startDate" | "isDoneToday" | "currentStreak" | "recentDays"
>;

/**
 * The last days of a habit, today last: days that were done one after the other are one band, in full colour for the
 * streak that goes on. A dot is a missed day, a dashed ring is today while it is open. `--band` is the height.
 */
export function DayChain({ habit, today, className }: { habit: ChainHabit; today: string; className: string }) {
  const [ref, count] = useDays();
  const { color, startDate } = habit;
  const since = streakStart(habit, today);
  const days = chainDays(habit, new Set(habit.recentDays), today, count);
  return (
    <span
      ref={ref}
      role="img"
      aria-label={`Xong ${days.filter((d) => d.state === "done").length} trong ${count} ngày qua`}
      className={`flex min-w-0 ${className}`}
    >
      {days.map((day, i) => {
        const current = day.date >= since;
        return (
          <span key={day.date} className="relative grid h-(--band) min-w-0 flex-1 place-items-center">
            {/* Only where there is room before it. */}
            {day.date === startDate && count > WEEK && i >= 4 && (
              <span className="absolute right-[calc(100%+8px)] text-[11px] whitespace-nowrap text-ink-muted">Bắt đầu {dayMonth(startDate)}</span>
            )}
            <Day
              day={day}
              look={current ? `${HABIT_FILL[color]} border-ink` : `${HABIT_PALE[color]} border-outline`}
              tick={count === WEEK || day.date === today ? (current ? HABIT_ON[color] : "text-ink") : undefined}
            />
          </span>
        );
      })}
    </span>
  );
}
