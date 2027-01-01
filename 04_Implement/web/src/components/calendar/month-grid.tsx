"use client";

import { useTexts } from "@/i18n/use-texts";
import { monthCells, weekdayHeaders } from "@/lib/calendar";

/** SC-06 field 3, month view: a dot on days with tasks, today circled, the picked day filled. */
export function MonthGrid({
  day,
  today,
  weekStart,
  counts,
  onPick,
}: {
  day: string;
  today: string;
  weekStart: number;
  /** Tasks per day. */
  counts: (date: string) => number;
  onPick: (date: string) => void;
}) {
  const t = useTexts();
  return (
    <div data-days className="rise grid grid-cols-7" role="group" aria-label={t.dates.month(day)}>
      {weekdayHeaders(weekStart, t.dates.weekdays).map((h) => (
        <div key={h} className="pb-2 text-center text-xs text-ink-muted">
          {h}
        </div>
      ))}
      {monthCells(day, weekStart).map((cell, i) => {
        if (!cell) return <div key={`blank-${i}`} />;
        const count = counts(cell);
        return (
          <button
            key={cell}
            type="button"
            onClick={() => onPick(cell)}
            aria-pressed={cell === day}
            aria-current={cell === today ? "date" : undefined}
            aria-label={t.calendar.dayWith(t.dates.long(cell), count)}
            className="relative grid h-11 place-items-center min-[880px]:h-[clamp(52px,calc((100dvh-320px)/6),84px)]"
          >
            <span
              className={`grid size-9 place-items-center rounded-full ${
                cell === day
                  ? "bg-ink font-medium text-paper"
                  : cell === today
                    ? "font-medium shadow-[inset_0_0_0_1px_var(--ink)]"
                    : "font-normal"
              }`}
            >
              {Number(cell.slice(8))}
            </span>
            {count > 0 && (
              <span aria-hidden="true" className="fade-in absolute top-[calc(50%+18px)] left-1/2 size-1 -translate-x-1/2 rounded-full bg-ink-muted" />
            )}
          </button>
        );
      })}
    </div>
  );
}
