"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { Note } from "@/components/ui/note";
import { Toast } from "@/components/ui/toast";
import { message } from "@/constants/messages";
import { useSettings } from "@/hooks/use-account";
import { useCheckIn, useHabit } from "@/hooks/use-habits";
import type { HabitDto } from "@/server/dtos/habit";
import type { HabitColor } from "@/shared/habit-schema";
import { Flame } from "./flame";
import { HabitActions } from "./habit-actions";
import { HABIT_FILL } from "./habit-colors";
import { HabitMonth } from "./habit-month";

const card = "rounded-[10px] border border-hairline bg-surface p-3 min-[880px]:px-4";
const heading = "text-[12px] font-semibold text-ink-muted";
const unit = <span className="text-[13px] font-semibold"> ngày</span>;

/** SC-11 field 2. The streak of now comes first and is the largest. */
function Tiles({ habit: { currentStreak, longestStreak }, rate }: { habit: HabitDto; rate: number }) {
  const small = (label: string, value: ReactNode) => (
    <div className={`flex flex-col justify-center gap-[5px] ${card} max-[374px]:px-2 max-[339px]:px-1.5`}>
      <dt className={`${heading} max-[339px]:text-[11px]`}>{label}</dt>
      <dd className="flex min-h-8 items-center text-[22px] leading-[1.15] font-bold whitespace-nowrap min-[880px]:min-h-0 min-[880px]:text-[28px]">
        <span>{value}</span>
      </dd>
    </div>
  );
  return (
    <dl className="grid grid-cols-[minmax(0,1.45fr)_repeat(2,minmax(0,1fr))] gap-2 min-[880px]:grid-cols-2 min-[880px]:gap-3">
      <div className={`flex flex-col gap-[5px] min-[880px]:relative min-[880px]:col-span-2 min-[880px]:justify-center min-[880px]:gap-1 min-[880px]:pl-[74px] ${card} max-[374px]:px-2`}>
        <dt className={heading}>Chuỗi hiện tại</dt>
        <dd className="flex items-center gap-[7px] text-[28px] leading-none font-bold whitespace-nowrap min-[880px]:text-[46px]">
          <Flame lit={currentStreak > 0} className="h-8 min-[880px]:absolute min-[880px]:top-1/2 min-[880px]:left-4 min-[880px]:h-14 min-[880px]:-translate-y-1/2" />
          <span>
            <span className="tracking-[-0.02em]">{currentStreak}</span>
            {unit}
          </span>
        </dd>
      </div>
      {small("Dài nhất", <>{longestStreak}{unit}</>)}
      {small("Hoàn thành", `${rate}%`)}
    </dl>
  );
}

const WEEKS = ["3 tuần trước", "2 tuần trước", "Tuần trước", "Tuần này"];

/** SC-11 field 5: done days of each week, 13px for a day. On computers 7 days are the height of the card. */
function WeekChart({ days, color }: { days: number[]; color: HabitColor }) {
  return (
    <section aria-labelledby="week-chart" className={`flex min-w-0 flex-col gap-2 min-[880px]:min-h-[220px] min-[880px]:py-4 ${card}`}>
      <h2 id="week-chart" className="text-[13px] font-bold text-ink-muted">
        4 tuần gần nhất
      </h2>
      {/* The names are a row of their own: one of two lines does not lift its bar. */}
      <div className="grid grid-cols-4 grid-rows-[1fr_auto] gap-x-2 gap-y-1 border-b border-outline pb-1 min-[880px]:flex-1">
        {days.map((n, i) => (
          <div key={WEEKS[i]} className="row-span-2 grid min-w-0 grid-rows-subgrid">
            <span style={{ "--days": n } as CSSProperties} className="flex flex-col items-center justify-end gap-1">
              <span className="hidden min-[880px]:block min-[880px]:grow-[calc(7-var(--days))]" />
              <b className="text-[12px]">{n}</b>
              {n > 0 && (
                <span
                  className={`h-[calc(var(--days)*13px)] w-9 rounded-t-[4px] border border-ink min-[880px]:h-auto min-[880px]:w-full min-[880px]:max-w-12 min-[880px]:grow-(--days) min-[880px]:basis-0 wide:max-w-14 ${HABIT_FILL[color]}`}
                />
              )}
            </span>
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
    <main className="px-[18px] pt-11 pb-8 min-[880px]:flex min-[880px]:min-h-dvh min-[880px]:px-9 min-[880px]:py-7">
      <div className="flex min-w-0 flex-1 flex-col gap-3.5 min-[880px]:gap-4">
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
            {/* On computers the month has the height of the window, with the numbers and the weeks beside it. */}
            <div className="flex flex-col gap-3.5 min-[880px]:grid min-[880px]:flex-1 min-[880px]:grid-cols-[minmax(0,1.49fr)_minmax(0,1fr)] min-[880px]:grid-rows-[auto_1fr] min-[880px]:gap-x-4 min-[880px]:gap-y-3 wide:grid-cols-[minmax(0,1.56fr)_minmax(0,1fr)] wide:gap-x-5">
              <Tiles habit={habit} rate={data.completionRate} />
              <HabitMonth
                className="min-[880px]:col-start-1 min-[880px]:row-span-2 min-[880px]:row-start-1"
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
