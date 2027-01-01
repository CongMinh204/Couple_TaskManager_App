"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { timeRange } from "@/components/tasks/task-format";
import { TaskLink } from "@/components/tasks/task-link";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icons";
import { useTexts } from "@/i18n/use-texts";
import { dayBlocks, hourRange } from "@/lib/calendar";
import type { TaskDto } from "@/server/dtos/task";
import { blockColors, blockRing } from "./block-colors";

const HOUR_PX = 44;

/** Timed tasks of the day by start and end; overlapping ones share the width. */
function HourStrip({ tasks, date, timeZone }: { tasks: TaskDto[]; date: string; timeZone: string }) {
  const t = useTexts();
  const blocks = dayBlocks(tasks, date, timeZone);
  const { fromHour, toHour } = hourRange(blocks, 6, 22);
  return (
    <div className="relative" role="group" aria-label={t.calendar.byHour}>
      {Array.from({ length: toHour - fromHour }, (_, i) => fromHour + i).map((h) => (
        <div key={h} className="grid h-11 grid-cols-[44px_1fr]">
          <span className="h-4 -translate-y-2 text-xs text-ink-faint">{String(h).padStart(2, "0")}:00</span>
          <div className="border-t border-hairline" />
        </div>
      ))}
      {blocks.map(({ task, startMin, endMin, lane, lanes }) => (
        <TaskLink
          key={task.id}
          data-block
          id={task.id}
          className="fade-in absolute overflow-hidden rounded-md px-3 py-1 text-xs"
          style={{
            ...blockColors(task),
            boxShadow: blockRing(task, false),
            top: ((startMin - fromHour * 60) * HOUR_PX) / 60 + 2,
            height: Math.max(28, ((endMin - startMin) * HOUR_PX) / 60 - 4),
            left: `calc(48px + (100% - 48px) * ${lane / lanes})`,
            width: `calc((100% - 48px) / ${lanes} - ${lane < lanes - 1 ? 4 : 0}px)`,
          }}
        >
          <b className={`block truncate text-sm ${task.status === "done" ? "line-through" : ""}`}>{task.title}</b>
          <span>{timeRange(t, task, timeZone)}</span>
        </TaskLink>
      ))}
    </div>
  );
}

/**
 * The picked day beside or under the month (UC-16): all-day tasks and the hours, or "Chưa có việc nào" and,
 * for the owner, a button to add a task on this day (UC-17).
 */
export function DayPanel({
  date,
  tasks,
  viewerTimeZone,
  readOnly,
  loading,
  fill = false,
}: {
  date: string;
  tasks: TaskDto[];
  viewerTimeZone: string;
  readOnly: boolean;
  loading: boolean;
  /** As high as its parent, with the hours scrolling inside. */
  fill?: boolean;
}) {
  const t = useTexts();
  const allDay = tasks.filter((task) => task.isAllDay);
  const scroller = useRef<HTMLDivElement>(null);
  // A day whose first task is late would look empty: it opens at that task, before it is first painted.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!fill || !el) return;
    const below = (el.querySelector("[data-block]")?.getBoundingClientRect().bottom ?? 0) - el.getBoundingClientRect().top + el.scrollTop;
    el.scrollTop = below > el.clientHeight ? below - el.clientHeight / 2 : 0;
  }, [fill, date, loading]);

  return (
    <section
      aria-label={t.calendar.pickedDay}
      className={`rise flex flex-col gap-3 [--turn:1] ${fill ? "h-full" : ""}`}
    >
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-medium min-[880px]:text-lg">{t.dates.long(date)}</h2>
        <span className={`text-sm text-ink-muted ${loading ? "late" : ""}`}>{loading ? t.common.loading : t.tasks.count(tasks.length)}</span>
      </div>

      <div ref={scroller} className={fill ? "-mt-2 -mr-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pt-2 pr-3 [scrollbar-width:thin]" : "contents"}>
        {!loading && tasks.length === 0 && (
          <EmptyState icon="calendar" className={fill ? "flex-1 justify-center" : ""}>
            {t.messages.MSG20}
            {!readOnly && (
              <Link
                href={`/tasks/new?date=${date}`}
                scroll={false}
                data-changes="add"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-track px-4 text-sm font-medium text-ink"
              >
                <Icon name="plus" size={16} />
                {t.calendar.addToDay}
              </Link>
            )}
          </EmptyState>
        )}

        {allDay.length > 0 && (
          <div>
            <div className="mb-2 hidden text-sm text-ink-muted min-[880px]:block">{t.tasks.allDay}</div>
            <ul className="flex flex-wrap gap-1 pb-2">
              {allDay.map((task) => (
                <li key={task.id} className="fade-in min-w-0">
                  <TaskLink
                    id={task.id}
                    className={`block truncate rounded-md px-3 py-1 text-sm font-medium ${task.status === "done" ? "line-through" : ""}`}
                    style={{ ...blockColors(task), boxShadow: blockRing(task, false) }}
                  >
                    {task.title}
                  </TaskLink>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tasks.length > 0 && <HourStrip tasks={tasks} date={date} timeZone={viewerTimeZone} />}
      </div>
    </section>
  );
}
