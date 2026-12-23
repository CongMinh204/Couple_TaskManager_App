"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/icons";
import { Note } from "@/components/ui/note";
import { Toast } from "@/components/ui/toast";
import { message } from "@/constants/messages";
import { useSettings } from "@/hooks/use-account";
import { useCheckIn, useHabit } from "@/hooks/use-habits";
import type { HabitColor } from "@/shared/habit-schema";
import { HabitActions } from "./habit-actions";
import { HabitMonth } from "./habit-month";
import { HABIT_FILL } from "./habit-tile";

function Tile({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="flex flex-col gap-[3px] rounded-[10px] border border-hairline bg-surface p-3">
      <span className="text-[12px] font-semibold text-ink-muted">{label}</span>
      <span className="text-[22px] font-bold">
        {value}
        {unit && <span className="text-[13px] font-medium"> {unit}</span>}
      </span>
    </div>
  );
}

const WEEKS = ["3 tuần trước", "2 tuần trước", "Tuần trước", "Tuần này"];

/** SC-11 field 5: done days of each week, 13px for a day. In wide windows 7 days are the height of the card. */
function WeekChart({ days, color }: { days: number[]; color: HabitColor }) {
  return (
    <section
      aria-labelledby="week-chart"
      className="flex min-w-0 flex-col gap-2 rounded-[10px] border border-hairline bg-surface p-3 min-[880px]:flex-[1_1_360px] min-[880px]:p-4"
    >
      <h2 id="week-chart" className="text-[13px] font-semibold text-ink-muted">
        4 tuần gần nhất
      </h2>
      <div className="flex items-end gap-2 border-b border-outline pb-1 wide:flex-1 wide:items-stretch">
        {days.map((n, i) => (
          <div key={WEEKS[i]} className="flex flex-1 flex-col items-center gap-1">
            <span className="hidden wide:block" style={{ flexGrow: 7 - n }} />
            <b className="text-[12px]">{n}</b>
            {n > 0 && (
              <span
                className={`w-9 rounded-t-[4px] border border-ink wide:w-20 wide:basis-0 ${HABIT_FILL[color]}`}
                style={{ height: 13 * n, flexGrow: n }}
              />
            )}
            <span className="text-center text-[11px] text-ink-muted">{WEEKS[i]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** SC-11 Habit Details (UC-28 to UC-32). Read-only for the partner (BR-04). */
export function HabitDetailScreen({ id }: { id: string }) {
  /** yyyy-MM; none is the current month of the owner. */
  const [month, setMonth] = useState<string>();
  const weekStart = useSettings().data?.settings.weekStart ?? 1;
  const { data, isPending, isError } = useHabit(id, month);
  const checkIn = useCheckIn();
  const habit = data?.habit;

  return (
    <main className="px-[18px] pt-11 pb-8 min-[880px]:px-9 min-[880px]:pt-7 min-[880px]:pb-12 wide:flex wide:min-h-dvh wide:pb-7">
      <div className="flex max-w-[1000px] flex-col gap-3.5 min-[880px]:gap-4 wide:max-w-none wide:flex-1">
        <div className="-ml-2 flex items-center gap-2">
          <Link href="/habits" aria-label="Quay lại" className="grid size-10 flex-none place-items-center">
            <Icon name="back" />
          </Link>
          <h1 className="min-w-0 flex-1 text-[17px] font-bold wrap-break-word min-[880px]:text-[26px]">{habit?.name}</h1>
          {habit && !data.readOnly && <HabitActions habit={habit} />}
        </div>
        {isPending && <p className="text-[14px] text-ink-muted">Đang tải…</p>}
        {isError && (
          <p role="alert" className="text-[14px] text-danger">
            Không tải được thói quen.
          </p>
        )}
        {data && habit && (
          <>
            {habit.isArchived && <Note icon="archive">Đã lưu trữ{!data.readOnly && " · khôi phục để chấm tiếp"}</Note>}
            <div className="grid grid-cols-3 gap-2 min-[880px]:gap-3">
              <Tile label="Chuỗi hiện tại" value={habit.currentStreak} unit="ngày" />
              <Tile label="Dài nhất" value={habit.longestStreak} unit="ngày" />
              <Tile label="Hoàn thành" value={`${data.completionRate}%`} />
            </div>
            <div className="flex flex-col gap-3.5 min-[880px]:flex-row min-[880px]:flex-wrap min-[880px]:items-start min-[880px]:gap-5 wide:flex-1 wide:items-stretch">
              <HabitMonth
                habit={habit}
                logs={data.monthLogs}
                month={month ?? data.today.slice(0, 7)}
                today={data.today}
                weekStart={weekStart}
                onMonth={(m) => setMonth(m === data.today.slice(0, 7) ? undefined : m)}
                onCheck={data.readOnly || habit.isArchived ? undefined : (date, delta) => checkIn.mutate({ id, date, delta })}
              />
              <WeekChart days={data.weeklyChart} color={habit.color} />
            </div>
          </>
        )}
      </div>
      {checkIn.isError && <Toast onDone={checkIn.reset}>{message("MSG21")}</Toast>}
    </main>
  );
}
