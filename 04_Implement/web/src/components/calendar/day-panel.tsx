"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { labelColor, longDate, timeRange } from "@/components/tasks/task-format";
import { TaskRow } from "@/components/tasks/task-row";
import { message } from "@/constants/messages";
import { dayStrip, minuteOfDay } from "@/lib/calendar";
import type { TaskDto } from "@/server/dtos/task";

const HOUR_PX = 44;
const GUTTER = 50;

function useNowMinute(timeZone: string, enabled: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [enabled]);
  return minuteOfDay(new Date(now), timeZone);
}

/** SC-06 field 7: hour strip with timed tasks and, on today, a line at the current time. */
function HourStrip({ tasks, date, isToday, timeZone }: { tasks: TaskDto[]; date: string; isToday: boolean; timeZone: string }) {
  const { blocks, fromHour, toHour } = dayStrip(tasks, date, timeZone);
  const nowMin = useNowMinute(timeZone, isToday);
  const hours = Array.from({ length: toHour - fromHour }, (_, i) => fromHour + i);
  const top = (min: number) => ((min - fromHour * 60) * HOUR_PX) / 60;
  const showNow = isToday && nowMin >= fromHour * 60 && nowMin <= toHour * 60;

  return (
    <div className="relative" role="group" aria-label="Lịch theo giờ">
      {hours.map((h) => (
        <div key={h} className="grid grid-cols-[44px_1fr]" style={{ height: HOUR_PX }}>
          <span className="text-[11px] text-ink-muted [transform:translateY(-7px)]">{String(h).padStart(2, "0")}:00</span>
          <div className="border-t border-hairline" />
        </div>
      ))}
      {blocks.map(({ task, startMin, endMin, lane, lanes }) => {
        const done = task.status === "done";
        return (
          <Link
            key={task.id}
            href={`/tasks/${task.id}`}
            className="absolute box-border overflow-hidden rounded-lg border border-l-[3px] border-hairline bg-surface px-2.5 py-[5px] text-xs outline-none focus-visible:ring-2 focus-visible:ring-ink"
            style={{
              top: top(startMin),
              height: Math.max(28, ((endMin - startMin) * HOUR_PX) / 60 - 2),
              left: `calc(${GUTTER}px + (100% - ${GUTTER + 4}px) * ${lane} / ${lanes})`,
              width: `calc((100% - ${GUTTER + 4}px) / ${lanes} - 2px)`,
              borderLeftColor: task.label ? labelColor(task.label.color) : "var(--ink)",
            }}
          >
            <b className={`block truncate text-[13px] ${done ? "text-ink-muted line-through" : ""}`}>{task.title}</b>
            <span className="text-ink-muted">{timeRange(task, timeZone)}</span>
          </Link>
        );
      })}
      {showNow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-1 h-px bg-danger"
          style={{ top: top(nowMin), left: GUTTER - 4 }}
        >
          <span className="absolute -top-[3px] -left-1 size-[7px] rounded-full bg-danger" />
        </div>
      )}
    </div>
  );
}

/**
 * SC-06 fields 5–7 and Figure 28 (UC-16, UC-17): the selected day with its all-day tasks, hour strip and
 * task list, or "Chưa có việc nào" and, for the owner, a button to add a task on this day.
 */
export function DayPanel({
  date,
  tasks,
  isToday,
  viewerTimeZone,
  readOnly,
  loading,
  onToggle,
  onDelete,
}: {
  date: string;
  tasks: TaskDto[];
  isToday: boolean;
  viewerTimeZone: string;
  readOnly: boolean;
  loading: boolean;
  onToggle: (task: TaskDto, done: boolean) => void;
  onDelete: (task: TaskDto) => void;
}) {
  const allDay = tasks.filter((t) => t.isAllDay);

  return (
    <section aria-label="Việc của ngày đã chọn" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-bold min-[880px]:text-[17px]">{longDate(date)}</h2>
        <span className="text-[13px] text-ink-muted">{loading ? "Đang tải…" : `${tasks.length} việc`}</span>
      </div>

      {!loading && tasks.length === 0 && (
        <div className="flex flex-col items-center gap-3 px-4 py-7 text-center text-ink-muted">
          <span className="grid size-16 place-items-center rounded-[18px] bg-track" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
              <path d="M3.5 10h17M8 3v4M16 3v4" />
            </svg>
          </span>
          <p>{message("MSG20")}</p>
          {!readOnly && (
            <Link
              href={`/tasks/new?date=${date}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-track px-4 text-[13px] font-semibold text-ink"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                +
              </span>
              Thêm việc vào ngày này
            </Link>
          )}
        </div>
      )}

      {tasks.length > 0 && (
        <>
          {allDay.length > 0 && (
            <div>
              <div className="mb-1.5 text-[13px] font-semibold text-ink-muted">Cả ngày</div>
              <ul className="flex flex-wrap gap-1.5">
                {allDay.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/tasks/${t.id}`}
                      className={`block rounded-lg bg-[color-mix(in_srgb,var(--accent-2)_35%,var(--paper))] px-2.5 py-1.5 text-[13px] font-medium ${
                        t.status === "done" ? "text-ink-muted line-through" : ""
                      }`}
                    >
                      {t.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <HourStrip tasks={tasks} date={date} isToday={isToday} timeZone={viewerTimeZone} />

          <div className="border-t border-hairline pt-1">
            <h3 className="sr-only">Danh sách việc</h3>
            <ul>
              {tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  today={date}
                  viewerTimeZone={viewerTimeZone}
                  readOnly={readOnly}
                  onToggle={(done) => onToggle(task, done)}
                  onDelete={() => onDelete(task)}
                />
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
