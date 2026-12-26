"use client";

import Link from "next/link";
import { useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { Note } from "@/components/ui/note";
import { Rolling } from "@/components/ui/rolling";
import { Toast } from "@/components/ui/toast";
import { message } from "@/constants/messages";
import { useSettings } from "@/hooks/use-account";
import { useCheckIn, useHabit } from "@/hooks/use-habits";
import { Turn, useTurns } from "@/hooks/use-motion";
import type { HabitDetailDto, HabitDto } from "@/server/dtos/habit";
import type { HabitColor } from "@/shared/habit-schema";
import { Flame } from "./flame";
import { HabitActions } from "./habit-actions";
import { streakDelay } from "./habit-card";
import { HABIT_FILL } from "./habit-colors";
import { HabitMonth } from "./habit-month";

const card = "rounded-[10px] border border-hairline bg-surface p-3 min-[880px]:px-4";
const heading = "text-[12px] font-semibold text-ink-muted";
const unit = <span className="text-[13px] font-semibold"> ngày</span>;
/** The cards come in one after the other: `turn` is the place of one of them. */
const rise = "animate-[rise_520ms_var(--ease)_backwards] [animation-delay:calc(var(--turn)*80ms)]";
const turn = (place: number) => ({ "--turn": place }) as CSSProperties;

/** SC-11 field 2. The streak of now comes first and is the largest. */
function Tiles({ habit, rate }: { habit: HabitDto; rate: number }) {
  const { currentStreak, longestStreak, isDoneToday } = habit;
  const small = (place: number, label: string, value: ReactNode) => (
    <div style={turn(place)} className={`flex flex-col justify-center gap-[5px] ${rise} ${card} max-[374px]:px-2 max-[339px]:px-1.5`}>
      <dt className={`${heading} max-[339px]:text-[11px]`}>{label}</dt>
      <dd className="flex min-h-8 items-center text-[22px] leading-[1.15] font-bold whitespace-nowrap min-[880px]:min-h-0 min-[880px]:text-[28px]">
        <span>{value}</span>
      </dd>
    </div>
  );
  return (
    <dl className="grid grid-cols-[minmax(0,1.45fr)_repeat(2,minmax(0,1fr))] gap-2 min-[880px]:grid-cols-2 min-[880px]:gap-3">
      <div style={turn(0)} className={`flex flex-col gap-[5px] ${rise} min-[880px]:relative min-[880px]:col-span-2 min-[880px]:justify-center min-[880px]:gap-1 min-[880px]:pl-[74px] ${card} max-[374px]:px-2`}>
        <dt className={heading}>Chuỗi hiện tại</dt>
        <dd className="flex items-center gap-[7px] text-[28px] leading-none font-bold whitespace-nowrap min-[880px]:text-[46px]">
          <Flame streak={currentStreak} done={isDoneToday} className="h-8 min-[880px]:absolute min-[880px]:top-1/2 min-[880px]:left-4 min-[880px]:h-14 min-[880px]:-translate-y-1/2" />
          <span>
            <span className="tracking-[-0.02em]">
              <Rolling value={currentStreak} delay={streakDelay(habit)} counts />
            </span>
            {unit}
          </span>
        </dd>
      </div>
      {small(1, "Dài nhất", <><Rolling value={longestStreak} delay={streakDelay(habit)} counts />{unit}</>)}
      {small(2, "Hoàn thành", <Rolling value={`${rate}%`} counts />)}
    </dl>
  );
}

const WEEKS = ["3 tuần trước", "2 tuần trước", "Tuần trước", "Tuần này"];

/** SC-11 field 5: done days of each week, 13px for a day. On computers 7 days are the height of the card. */
function WeekChart({ days, color }: { days: number[]; color: HabitColor }) {
  return (
    <section aria-labelledby="week-chart" style={turn(3)} className={`${rise} flex min-w-0 flex-col gap-2 min-[880px]:min-h-[220px] min-[880px]:py-4 ${card}`}>
      <h2 id="week-chart" className="text-[13px] font-bold text-ink-muted">
        4 tuần gần nhất
      </h2>
      {/* The names are a row of their own: one of two lines does not lift its bar. */}
      <div className="grid grid-cols-4 grid-rows-[1fr_auto] gap-x-2 gap-y-1 border-b border-outline pb-1 min-[880px]:flex-1">
        {days.map((n, i) => (
          <div key={WEEKS[i]} className="row-span-2 grid min-w-0 grid-rows-subgrid">
            {/* The bar grows with the number of days, and what is on it goes up with it. On phones its place is there from the start. */}
            <span
              style={{ "--days": n, "--room": n && `${n * 13 + 21.4}px`, animationDelay: `${400 + 70 * i}ms` } as CSSProperties}
              className="flex animate-[grow_700ms_var(--ease)_backwards] flex-col items-center justify-end gap-1 [transition:--days_600ms_var(--ease),min-height_600ms_var(--ease)] max-[879px]:min-h-(--room)"
            >
              <span className="hidden min-[880px]:block min-[880px]:grow-[calc(7-var(--days))]" />
              <b className="text-[12px]">
                <Rolling value={n} />
              </b>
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

/** On computers the month has the height of the window, with the numbers and the weeks beside it. */
function HabitBoard({ data, ...month }: { data: HabitDetailDto } & Pick<ComponentProps<typeof HabitMonth>, "month" | "weekStart" | "onMonth" | "onCheck">) {
  const at = useTurns();
  return (
    <div className="flex flex-col gap-3.5 min-[880px]:grid min-[880px]:flex-1 min-[880px]:grid-cols-[minmax(0,1.49fr)_minmax(0,1fr)] min-[880px]:grid-rows-[auto_1fr] min-[880px]:gap-x-4 min-[880px]:gap-y-3 wide:grid-cols-[minmax(0,1.56fr)_minmax(0,1fr)] wide:gap-x-5">
      <Turn value={at(0)}>
        <Tiles habit={data.habit} rate={data.completionRate} />
      </Turn>
      <Turn value={at(2)}>
        <HabitMonth
          className={`min-[880px]:col-start-1 min-[880px]:row-span-2 min-[880px]:row-start-1 ${rise} [--turn:2]`}
          habit={data.habit}
          logs={data.monthLogs}
          today={data.today}
          {...month}
        />
      </Turn>
      <WeekChart days={data.weeklyChart} color={data.habit.color} />
    </div>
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
    <main className="px-[18px] pt-(--clock) pb-8 min-[880px]:flex min-[880px]:min-h-dvh min-[880px]:px-9 min-[880px]:py-7">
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
            <HabitBoard
              data={data}
              month={month ?? data.today.slice(0, 7)}
              weekStart={weekStart}
              onMonth={(m) => setMonth(m === data.today.slice(0, 7) ? undefined : m)}
              onCheck={data.readOnly || habit.isArchived ? undefined : (date, delta) => checkIn.mutate({ id, date, delta })}
            />
          </>
        )}
      </div>
      {checkIn.isError && <Toast onDone={checkIn.reset}>{message("MSG21")}</Toast>}
    </main>
  );
}
