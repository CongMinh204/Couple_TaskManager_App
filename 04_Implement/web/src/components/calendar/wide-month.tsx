"use client";

import { useEffect, useRef, useState } from "react";
import { useTexts } from "@/i18n/use-texts";
import { weekdayHeaders } from "@/lib/calendar";
import type { TaskDto } from "@/server/dtos/task";
import { blockColors, blockRing } from "./block-colors";

/** Heights in a day: its number, and one task with the gap over it. */
const NUMBER_PX = 36;
const TASK_PX = 20;

/**
 * The month on wide windows. Whole weeks fill the height, each day lists its tasks in the colours of the
 * week view, and "+N việc" stands for those that do not fit: the panel beside the month has them all.
 */
export function WideMonth({
  day,
  days,
  today,
  weekStart,
  tasksByDay,
  onPick,
}: {
  day: string;
  /** Every day on screen, whole weeks. */
  days: string[];
  today: string;
  weekStart: number;
  tasksByDay: Record<string, TaskDto[]>;
  onPick: (date: string) => void;
}) {
  const t = useTexts();
  const grid = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const weeks = days.length / 7;
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setRoom(Math.floor((el.clientHeight / weeks - NUMBER_PX) / TASK_PX)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [weeks]);

  return (
    <section
      aria-label={t.calendar.views.month}
      data-days
      className="rise flex min-w-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-hairline bg-surface"
    >
      <div className="grid grid-cols-7 py-2 text-center text-[12px] font-semibold text-ink-muted">
        {weekdayHeaders(weekStart, t.dates.weekdays).map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
      <div ref={grid} role="group" aria-label={t.dates.month(day)} className="grid min-h-0 flex-1 auto-rows-fr grid-cols-7">
        {days.map((d) => {
          const tasks = tasksByDay[d] ?? [];
          const shown = tasks.length <= room ? tasks : tasks.slice(0, Math.max(0, room - 1));
          return (
            <button
              key={d}
              type="button"
              onClick={() => onPick(d)}
              aria-pressed={d === day}
              aria-current={d === today ? "date" : undefined}
              aria-label={t.calendar.dayWith(t.dates.long(d), tasks.length)}
              className={`flex min-w-0 flex-col gap-0.5 overflow-hidden border-t border-l border-hairline px-1 pt-1 text-left -outline-offset-2 hover:bg-track/50 aria-pressed:bg-highlight/60 [&:nth-child(7n+1)]:border-l-0 ${
                d.slice(0, 7) === day.slice(0, 7) ? "" : "opacity-55"
              }`}
            >
              <span
                className={`grid size-[30px] flex-none place-items-center self-center rounded-full text-[14px] ${
                  d === day
                    ? "bg-ink font-bold text-paper"
                    : d === today
                      ? "font-bold shadow-[inset_0_0_0_1.5px_var(--ink)]"
                      : "font-medium"
                }`}
              >
                {Number(d.slice(8))}
              </span>
              {shown.map((task) => (
                <span
                  key={task.id}
                  className={`fade-in flex-none truncate rounded-[5px] px-1.5 text-[12px] leading-[18px] font-semibold ${task.status === "done" ? "line-through" : ""}`}
                  style={{ ...blockColors(task), boxShadow: blockRing(task, false) }}
                >
                  {task.title}
                </span>
              ))}
              {tasks.length > shown.length && (
                <span className="fade-in flex-none px-1.5 text-[12px] leading-[18px] font-semibold text-ink-muted">
                  {t.calendar.more(tasks.length - shown.length)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
