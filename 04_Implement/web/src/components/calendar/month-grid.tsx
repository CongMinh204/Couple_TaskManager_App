"use client";

import { longDate } from "@/components/tasks/task-format";
import { monthCells, monthTitle, weekdayHeaders } from "@/lib/calendar";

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
  return (
    <div data-days className="rise grid grid-cols-7" role="group" aria-label={monthTitle(day)}>
      {weekdayHeaders(weekStart).map((h) => (
        <div key={h} className="pt-0.5 pb-1.5 text-center text-[12px] font-semibold text-ink-muted">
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
            aria-label={`${longDate(cell)}, ${count ? `${count} việc` : "không có việc"}`}
            className="relative grid h-[42px] place-items-center min-[880px]:h-[52px]"
          >
            <span
              className={`grid size-[34px] place-items-center rounded-full text-[14px] min-[880px]:size-[38px] ${
                cell === day
                  ? "bg-ink font-bold text-paper"
                  : cell === today
                    ? "font-bold shadow-[inset_0_0_0_1.5px_var(--ink)]"
                    : "font-medium"
              }`}
            >
              {Number(cell.slice(8))}
            </span>
            {count > 0 && (
              <span aria-hidden="true" className="fade-in absolute bottom-px left-1/2 -ml-0.5 size-1 rounded-full bg-ink-muted min-[880px]:bottom-0.5" />
            )}
          </button>
        );
      })}
    </div>
  );
}
