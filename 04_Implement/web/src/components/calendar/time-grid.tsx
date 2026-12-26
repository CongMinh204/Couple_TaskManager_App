"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { clock, timeRange } from "@/components/tasks/task-format";
import { useClock } from "@/hooks/use-clock";
import { useTexts } from "@/i18n/use-texts";
import { dayBlocks, hourRange, minuteOfDay, weekdayOf } from "@/lib/calendar";
import { utcOffsetLabel } from "@/lib/dates";
import type { TaskDto } from "@/server/dtos/task";
import { blockColors, blockRing } from "./block-colors";

const HOUR_PX = 44;
const TODAY_TINT = "color-mix(in srgb, var(--accent-2) 12%, transparent)";

/** Red line at the current time, across today's column. */
function NowLine({ top, reveal }: { top: number; reveal: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // Before the first paint: the hours would jump.
  useLayoutEffect(() => {
    if (reveal) ref.current?.scrollIntoView({ block: "nearest" });
  }, [reveal]);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 z-[2] h-0.5 scroll-mb-24 bg-danger"
      style={{ top }}
    >
      <span className="absolute -top-[5px] -left-1.5 size-3 rounded-full bg-danger" />
    </div>
  );
}

/**
 * Days as columns with hours down the side (SC-06 week view; boards "Lịch tuần", "Lịch 3 ngày"):
 * weekday and date, all-day tasks, then timed tasks by start and end.
 */
export function TimeGrid({
  days,
  today,
  tasksByDay,
  timeZone,
  phone,
  openId,
  onOpen,
  onPickDay,
  detail,
}: {
  days: string[];
  today: string;
  tasksByDay: Record<string, TaskDto[]>;
  timeZone: string;
  phone: boolean;
  openId?: string;
  onOpen: (id: string | undefined) => void;
  onPickDay: (day: string) => void;
  /** Shown beside the open task. Phones show theirs at the bottom of the screen instead. */
  detail?: ReactNode;
}) {
  const t = useTexts();
  const nowMin = minuteOfDay(new Date(useClock()), timeZone);
  const blocks = days.map((d) => dayBlocks(tasksByDay[d] ?? [], d, timeZone));
  const { fromHour, toHour } = hourRange(blocks.flat(), 6, 23);
  const y = (min: number) => ((min - fromHour * 60) * HOUR_PX) / 60;
  const height = (toHour - fromHour) * HOUR_PX;
  // Seven columns on a phone leave room for the titles only.
  const narrow = phone && days.length === 7;
  const gutter = phone ? 30 : 52;
  const columns = { gridTemplateColumns: `${gutter}px repeat(${days.length}, minmax(0, 1fr))` };
  const toggle = (task: TaskDto) => onOpen(task.id === openId ? undefined : task.id);
  const describe = (task: TaskDto) => t.tasks.spoken(task.title, timeRange(t, task, timeZone), task.status === "done");

  const openDay = days.findIndex((d) => tasksByDay[d]?.some((task) => task.id === openId));
  const openTop = y(blocks[openDay]?.find((b) => b.task.id === openId)?.startMin ?? fromHour * 60);
  const onRight = openDay <= 3;
  const side = `calc((100% - ${gutter}px) * ${(onRight ? openDay + 1 : days.length - openDay) / days.length} + ${onRight ? gutter + 8 : 8}px)`;

  return (
    <div data-days className="rise">
      <div className={phone ? "sticky top-0 z-[3] bg-paper" : ""}>
        <div className="grid" style={columns}>
          <div className="self-end pb-1.5 text-[11px] text-ink-muted">
            {!phone && utcOffsetLabel(timeZone, new Date(`${days[0]}T12:00:00Z`))}
          </div>
          {days.map((d) => (
            <button
              key={d}
              type="button"
              aria-label={t.dates.long(d)}
              aria-current={d === today ? "date" : undefined}
              onClick={() => onPickDay(d)}
              className="flex flex-col items-center gap-0.5 pb-1.5"
            >
              <span className={`font-semibold ${phone ? "text-[11px]" : "text-[12px]"} ${d === today ? "" : "text-ink-muted"}`}>
                {t.dates.weekdays[weekdayOf(d)]}
              </span>
              <span
                className={`grid place-items-center rounded-full ${phone ? "size-[30px] text-[15px]" : "size-10 text-[22px]"} ${
                  d === today ? "bg-ink font-bold text-paper" : "font-medium"
                }`}
              >
                {Number(d.slice(8))}
              </span>
            </button>
          ))}
        </div>

        <div className="grid border-t border-b border-t-hairline border-b-[color-mix(in_srgb,var(--ink)_30%,transparent)]" style={columns}>
          <div className={`pt-1.5 leading-[1.2] text-ink-muted ${phone ? "text-[10px]" : "text-[11px]"}`}>{t.calendar.allDay}</div>
          {days.map((d) => (
            <div
              key={d}
              className={`box-content flex flex-col gap-0.5 border-l border-hairline px-0.5 py-[3px] ${phone ? "min-h-[26px]" : "min-h-8"}`}
              style={{ background: d === today ? TODAY_TINT : undefined }}
            >
              {(tasksByDay[d] ?? [])
                .filter((task) => task.isAllDay)
                .map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    aria-label={describe(task)}
                    aria-pressed={task.id === openId}
                    onClick={() => toggle(task)}
                    className={`fade-in overflow-hidden rounded-[5px] text-left leading-[1.3] font-semibold whitespace-nowrap ${
                      narrow ? "px-[3px] py-0.5 text-[10.5px]" : phone ? "px-[3px] py-0.5 text-[12.5px]" : "px-[7px] py-[3px] text-[12px] text-ellipsis"
                    } ${task.status === "done" ? "line-through" : ""}`}
                    style={{ ...blockColors(task), boxShadow: blockRing(task, task.id === openId) }}
                  >
                    {task.title}
                  </button>
                ))}
            </div>
          ))}
        </div>
      </div>

      <div className="relative grid" style={{ ...columns, height }}>
        <div className="relative">
          {Array.from({ length: toHour - fromHour - 1 }, (_, i) => fromHour + i + 1).map((h) => (
            <span
              key={h}
              className={`absolute -translate-y-1/2 text-[11px] text-ink-muted ${phone ? "left-0" : "right-2"}`}
              style={{ top: y(h * 60) }}
            >
              {String(h).padStart(2, "0")}
              {phone ? "" : ":00"}
            </span>
          ))}
        </div>
        {days.map((d, i) => (
          <div
            key={d}
            className="relative border-l border-hairline"
            style={{
              background: `repeating-linear-gradient(to bottom, transparent 0 ${HOUR_PX - 1}px, var(--hairline) ${HOUR_PX - 1}px ${HOUR_PX}px)${
                d === today ? `, ${TODAY_TINT}` : ""
              }`,
            }}
          >
            {blocks[i].map(({ task, startMin, endMin, lane, lanes }) => {
              const start = clock(task.startAt!, timeZone);
              const short = endMin - startMin < 60;
              return (
                <button
                  key={task.id}
                  type="button"
                  aria-label={describe(task)}
                  aria-pressed={task.id === openId}
                  onClick={() => toggle(task)}
                  className={`fade-in absolute flex flex-col justify-start overflow-hidden rounded-md text-left leading-tight ${
                    phone ? "px-[3px]" : "px-[7px]"
                  } ${narrow ? "text-[11px]" : phone ? "text-[13px]" : "text-[12.5px]"} ${task.id === openId ? "z-[1]" : ""}`}
                  style={{
                    ...blockColors(task),
                    boxShadow: blockRing(task, task.id === openId),
                    top: y(startMin) + 1,
                    height: Math.max(((endMin - startMin) * HOUR_PX) / 60 - 3, narrow ? 18 : 20),
                    left: `calc(${(lane * 100) / lanes}% + 1px)`,
                    width: `calc(${100 / lanes}% - ${narrow ? 2 : 5}px)`,
                    paddingBlock: short ? (endMin - startMin < 42 ? 1 : 5) : 4,
                  }}
                >
                  <span
                    className={`flex-none font-semibold ${short ? "overflow-hidden text-ellipsis whitespace-nowrap" : ""} ${
                      task.status === "done" ? "line-through" : ""
                    }`}
                  >
                    {short && !narrow ? `${task.title}, ${start}` : task.title}
                  </span>
                  {!short && !narrow && (
                    <span className="text-[12px] whitespace-nowrap">{lanes > 1 ? start : timeRange(t, task, timeZone)}</span>
                  )}
                </button>
              );
            })}
            {d === today && nowMin >= fromHour * 60 && nowMin <= toHour * 60 && (
              // Phones scroll the hours inside the screen: late in the day the line would start out of sight.
              <NowLine top={y(nowMin)} reveal={phone} />
            )}
          </div>
        ))}

        {detail && openDay >= 0 && (
          <section
            aria-label={t.tasks.details}
            // As high as the task it belongs to, but never past the end of the grid.
            ref={(el) => {
              if (el) el.style.top = `${Math.max(4, Math.min(openTop - 9, height - el.offsetHeight - 4))}px`;
            }}
            className="fade-in absolute z-[3] w-[330px] rounded-xl bg-popover p-4 shadow-[0_0_0_1px_color-mix(in_srgb,var(--ink)_20%,transparent),0_16px_36px_-12px_color-mix(in_srgb,var(--shade)_50%,transparent)]"
            style={onRight ? { left: side } : { right: side }}
          >
            {detail}
          </section>
        )}
      </div>
    </div>
  );
}
