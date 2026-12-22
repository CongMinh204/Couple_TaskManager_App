"use client";

import { useState } from "react";
import { PageHeader, SettingsLink } from "@/components/shell/page-header";
import { ViewSwitch } from "@/components/shell/view-switch";
import { useDeleteTask } from "@/components/tasks/delete-task";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { longDate } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { message } from "@/constants/messages";
import { useSession, useSettings } from "@/hooks/use-account";
import { useCalendar, useSetTaskDone } from "@/hooks/use-tasks";
import { useViewing } from "@/hooks/use-viewing";
import {
  addDays,
  addMonths,
  bucketByDay,
  monthCells,
  monthRange,
  monthTitle,
  weekDays,
  weekRange,
  weekTitle,
  weekdayHeaders,
} from "@/lib/calendar";
import { localDate } from "@/lib/task-groups";
import type { TaskDto } from "@/server/dtos/task";
import { DayPanel } from "./day-panel";

type Mode = "month" | "week";

const segment =
  "rounded-full px-3 py-[5px] text-[13px] font-medium text-ink-muted aria-pressed:bg-paper aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-sm";

function DayButton({
  date,
  selected,
  today,
  count,
  tall,
  heading,
  onSelect,
}: {
  date: string;
  selected: boolean;
  today: boolean;
  count: number;
  tall?: boolean;
  heading?: string;
  onSelect: () => void;
}) {
  const day = Number(date.slice(8));
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-current={today ? "date" : undefined}
      aria-label={`${longDate(date)}${count ? `, ${count} việc` : ", không có việc"}`}
      className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ink ${
        tall ? "h-16" : "h-[46px]"
      }`}
    >
      {heading && <span className="text-[11px] font-semibold text-ink-muted">{heading}</span>}
      <span
        className={`grid size-[38px] place-items-center rounded-full text-sm ${
          selected
            ? "bg-ink font-bold text-paper"
            : today
              ? "font-bold shadow-[inset_0_0_0_1.5px_var(--ink)]"
              : "font-medium"
        }`}
      >
        {day}
      </span>
      <span
        aria-hidden="true"
        className={`size-1 rounded-full bg-ink-muted ${count ? "opacity-100" : "opacity-0"} ${tall ? "" : "absolute bottom-0.5"}`}
      />
    </button>
  );
}

/** SC-06 Lịch (UC-15, UC-16, UC-17): month or week of the person being viewed and the selected day. */
export function CalendarScreen() {
  const session = useSession().data;
  const weekStart = useSettings().data?.settings.weekStart ?? 1;
  const { ownerId, readOnly } = useViewing();
  const { isHidden } = usePendingDeletes();
  const setDone = useSetTaskDone();
  const del = useDeleteTask();

  const viewerTz = session?.timeZone ?? "UTC";
  const today = localDate(new Date(), viewerTz);
  const [mode, setMode] = useState<Mode>("month");
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? today;

  const { from, to } = mode === "month" ? monthRange(day) : weekRange(day, weekStart);
  const calendar = useCalendar({ ownerId, from, to });
  const visible: TaskDto[] = (calendar.data?.tasks ?? []).filter((t) => !isHidden(t));
  const byDay = bucketByDay(visible, viewerTz, from, to);
  const dayTasks = byDay[day] ?? [];

  const step = (dir: 1 | -1) => setPicked(mode === "month" ? addMonths(day, dir) : addDays(day, 7 * dir));
  const nav = "grid size-10 place-items-center rounded-lg text-ink hover:bg-track";

  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-3.5 px-[18px] pt-12 pb-28 min-[880px]:max-w-[1040px] min-[880px]:pb-10">
      <PageHeader title="Lịch" action={<SettingsLink />} />
      <div className="min-[880px]:max-w-[420px]">
        <ViewSwitch />
      </div>

      <div className="flex flex-col gap-5 min-[880px]:grid min-[880px]:grid-cols-2 min-[880px]:items-start">
        <section
          aria-label="Lịch"
          className="flex flex-col gap-3 min-[880px]:rounded-[10px] min-[880px]:border min-[880px]:border-hairline min-[880px]:bg-surface min-[880px]:p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div role="group" aria-label="Kiểu xem" className="inline-flex rounded-full bg-track p-[3px]">
              <button type="button" className={segment} aria-pressed={mode === "month"} onClick={() => setMode("month")}>
                Tháng
              </button>
              <button type="button" className={segment} aria-pressed={mode === "week"} onClick={() => setMode("week")}>
                Tuần
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPicked(null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-track px-3.5 text-[13px] font-semibold"
            >
              <Icon name="calendar" size={16} />
              Hôm nay
            </button>
          </div>

          <div className="flex items-center gap-0.5">
            <button type="button" className={nav} aria-label={mode === "month" ? "Tháng trước" : "Tuần trước"} onClick={() => step(-1)}>
              <Icon name="back" />
            </button>
            <b aria-live="polite" className="flex-1 text-center text-base">
              {mode === "month" ? monthTitle(day) : weekTitle(day, weekStart)}
            </b>
            <button type="button" className={nav} aria-label={mode === "month" ? "Tháng sau" : "Tuần sau"} onClick={() => step(1)}>
              <Icon name="chevron" />
            </button>
          </div>

          {mode === "month" ? (
            <div className="grid grid-cols-7" role="group" aria-label={monthTitle(day)}>
              {weekdayHeaders(weekStart).map((h) => (
                <div key={h} className="pt-0.5 pb-1.5 text-center text-xs font-semibold text-ink-muted">
                  {h}
                </div>
              ))}
              {monthCells(day, weekStart).map((cell, i) =>
                cell ? (
                  <DayButton
                    key={cell}
                    date={cell}
                    selected={cell === day}
                    today={cell === today}
                    count={byDay[cell]?.length ?? 0}
                    onSelect={() => setPicked(cell)}
                  />
                ) : (
                  <div key={`blank-${i}`} />
                ),
              )}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1" role="group" aria-label={weekTitle(day, weekStart)}>
              {weekDays(day, weekStart).map((d, i) => (
                <DayButton
                  key={d}
                  date={d}
                  heading={weekdayHeaders(weekStart)[i]}
                  tall
                  selected={d === day}
                  today={d === today}
                  count={byDay[d]?.length ?? 0}
                  onSelect={() => setPicked(d)}
                />
              ))}
            </div>
          )}
          {calendar.isError && (
            <p role="alert" className="text-center text-sm text-danger">
              Không tải được lịch.
            </p>
          )}
        </section>

        <div className="border-t border-hairline pt-3 min-[880px]:rounded-[10px] min-[880px]:border min-[880px]:bg-surface min-[880px]:p-4">
          <DayPanel
            date={day}
            tasks={dayTasks}
            isToday={day === today}
            viewerTimeZone={viewerTz}
            readOnly={readOnly || (calendar.data?.readOnly ?? false)}
            loading={calendar.isPending}
            onToggle={(task, done) => setDone.mutate({ id: task.id, done })}
            onDelete={(task) => del.request(task)}
          />
          {setDone.isError && (
            <p role="alert" className="pt-2 text-center text-sm text-danger">
              {message("MSG21")}
            </p>
          )}
        </div>
      </div>
      {del.dialog}
    </main>
  );
}
