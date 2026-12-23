"use client";

import Link from "next/link";
import { labelStroke, longDate, timeRange } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { message } from "@/constants/messages";
import { dayBlocks, hourRange } from "@/lib/calendar";
import type { TaskDto } from "@/server/dtos/task";

const HOUR_PX = 44;

/** Timed tasks of the day by start and end; overlapping ones share the width. */
function HourStrip({ tasks, date, timeZone }: { tasks: TaskDto[]; date: string; timeZone: string }) {
  const blocks = dayBlocks(tasks, date, timeZone);
  const { fromHour, toHour } = hourRange(blocks, 6, 22);
  return (
    <div className="relative" role="group" aria-label="Lịch theo giờ">
      {Array.from({ length: toHour - fromHour }, (_, i) => fromHour + i).map((h) => (
        <div key={h} className="grid h-11 grid-cols-[44px_1fr]">
          <span className="-translate-y-[7px] text-[11px] text-ink-muted">{String(h).padStart(2, "0")}:00</span>
          <div className="border-t border-hairline" />
        </div>
      ))}
      {blocks.map(({ task, startMin, endMin, lane, lanes }) => (
        <Link
          key={task.id}
          href={`/tasks/${task.id}`}
          className="absolute overflow-hidden rounded-lg border border-l-[3px] border-hairline bg-surface px-2.5 py-[5px] text-[12px]"
          style={{
            top: ((startMin - fromHour * 60) * HOUR_PX) / 60,
            height: Math.max(28, ((endMin - startMin) * HOUR_PX) / 60 - 3),
            left: `calc(50px + (100% - 54px) * ${lane / lanes})`,
            width: `calc((100% - 54px) / ${lanes} - ${lane < lanes - 1 ? 2 : 0}px)`,
            borderLeftColor: task.label ? labelStroke(task.label.color) : "var(--ink)",
          }}
        >
          <b className={`block truncate text-[13px] ${task.status === "done" ? "text-ink-muted line-through" : ""}`}>{task.title}</b>
          <span className="text-ink-muted">{timeRange(task, timeZone)}</span>
        </Link>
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
}: {
  date: string;
  tasks: TaskDto[];
  viewerTimeZone: string;
  readOnly: boolean;
  loading: boolean;
}) {
  const allDay = tasks.filter((t) => t.isAllDay);
  return (
    <section aria-label="Việc của ngày đã chọn" className="flex flex-col gap-2.5 min-[880px]:gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[16px] font-bold min-[880px]:text-[17px]">{longDate(date)}</h2>
        <span className="text-[13px] text-ink-muted">{loading ? "Đang tải…" : `${tasks.length} việc`}</span>
      </div>

      {!loading && tasks.length === 0 && (
        <div className="flex flex-col items-center gap-3 px-4 py-7 text-center text-ink-muted">
          <span className="grid size-16 place-items-center rounded-[18px] bg-sidebar">
            <Icon name="calendar" size={24} />
          </span>
          {message("MSG20")}
          {!readOnly && (
            <Link
              href={`/tasks/new?date=${date}`}
              scroll={false}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-track px-3.5 text-[13px] font-semibold text-ink"
            >
              <Icon name="plus" size={16} />
              Thêm việc vào ngày này
            </Link>
          )}
        </div>
      )}

      {allDay.length > 0 && (
        <div>
          <div className="mb-1.5 hidden text-[13px] font-semibold text-ink-muted min-[880px]:block">Cả ngày</div>
          <ul className="flex flex-wrap gap-1.5 min-[880px]:-my-[3px]">
            {allDay.map((t) => (
              <li key={t.id} className="min-w-0">
                <Link
                  href={`/tasks/${t.id}`}
                  className={`block truncate rounded-lg bg-highlight px-2.5 py-1.5 text-[13px] font-medium min-[880px]:leading-4 ${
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

      {tasks.length > 0 && <HourStrip tasks={tasks} date={date} timeZone={viewerTimeZone} />}
    </section>
  );
}
