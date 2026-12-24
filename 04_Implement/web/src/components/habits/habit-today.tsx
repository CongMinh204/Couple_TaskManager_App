"use client";

import { useRef } from "react";
import { dayMonth } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { isDue } from "@/lib/habits";
import type { HabitDto } from "@/server/dtos/habit";
import { HabitRing } from "./habit-ring";

/** What is said about today: SC-09 field 2. */
export function TodayWords({ habit, today }: { habit: HabitDto; today: string }) {
  const { startDate, dailyTarget, todayCount, unit, isDoneToday } = habit;
  if (startDate > today) return `Bắt đầu ${dayMonth(startDate)}`;
  const count = `${todayCount}/${dailyTarget}`;
  if (isDoneToday && dailyTarget === 1) return <b className="text-ink">Đã xong hôm nay</b>;
  if (isDoneToday) {
    return (
      <>
        <b className="text-ink">Đã xong</b> · {count} {unit}
      </>
    );
  }
  if (!todayCount && !isDue(habit, today)) return "Hôm nay nghỉ";
  if (dailyTarget === 1) return "Chưa xong hôm nay";
  return (
    <>
      hôm nay <b className="text-ink">{count}</b> {unit}
    </>
  );
}

const button = "relative grid flex-none place-items-center rounded-xl transition-transform duration-[120ms] active:scale-95";
const outlined = "border-[1.5px] border-outline disabled:pointer-events-none disabled:opacity-[.42]";

/** Quick taps may be one too many for the day: this long after the last one needed they take nothing back. */
const SETTLE_MS = 600;

/**
 * SC-09 field 3: adds a check until the day is done. Then it is a tick, which takes the last check back; with a target
 * of 1 the ones of the day.
 */
export function CheckButton({
  habit: { name, dailyTarget, todayCount, isDoneToday },
  disabled,
  className = "size-11",
  onCheck,
}: {
  habit: HabitDto;
  disabled?: boolean;
  className?: string;
  onCheck: (delta: number) => void;
}) {
  const once = dailyTarget === 1;
  const doneAt = useRef(0);
  function press() {
    if (!isDoneToday) {
      if (!once && todayCount + 1 === dailyTarget) doneAt.current = Date.now();
      onCheck(1);
    } else if (Date.now() - doneAt.current > SETTLE_MS) onCheck(once ? -todayCount : -1);
  }
  return (
    <button
      type="button"
      aria-label={`${once ? "Đã xong hôm nay" : isDoneToday ? "Đã xong, bỏ lần vừa ghi" : "Thêm một lần"}: ${name}`}
      aria-pressed={once ? isDoneToday : undefined}
      disabled={disabled}
      onClick={press}
      className={`${button} ${isDoneToday ? "bg-ink text-paper" : outlined} ${className}`}
    >
      <Icon name={once || isDoneToday ? "check" : "plus"} strokeWidth={isDoneToday ? 2.2 : 1.8} />
    </button>
  );
}

/** SC-11: the checks of today under the days of the month. Here more of them than needed can be added. */
export function TodayRow({ habit, today, onCheck }: { habit: HabitDto; today: string; onCheck: (delta: number) => void }) {
  const { name, dailyTarget, todayCount, unit, isDoneToday } = habit;
  const counting = dailyTarget > 1;
  const step = (label: string, icon: "minus" | "plus", delta: 1 | -1) => (
    <button
      type="button"
      aria-label={`${label}: ${name}`}
      disabled={todayCount + delta < 0}
      onClick={() => onCheck(delta)}
      className={`${button} ${outlined} size-11`}
    >
      <Icon name={icon} />
    </button>
  );
  return (
    <div className="flex items-center gap-3 border-t border-hairline pt-2.5">
      <HabitRing habit={habit} today={today} className="size-[52px] min-[880px]:size-14" />
      <p aria-live="polite" className="flex min-w-0 flex-1 flex-col gap-px text-[13px] font-semibold text-ink-muted">
        {counting && (todayCount > 0 || isDue(habit, today)) ? (
          <>
            <span className="wrap-break-word">
              Hôm nay{" "}
              <b className="ml-1.5 text-[15px] text-ink">
                {todayCount}/{dailyTarget}
              </b>{" "}
              {unit}
            </span>
            {isDoneToday && <b className="text-[12px] text-ink">Đã xong</b>}
          </>
        ) : (
          <span>
            <TodayWords habit={habit} today={today} />
          </span>
        )}
      </p>
      {counting ? (
        <span className="flex gap-2">
          {step("Bớt một lần", "minus", -1)}
          {step("Thêm một lần", "plus", 1)}
        </span>
      ) : (
        <CheckButton habit={habit} onCheck={onCheck} />
      )}
    </div>
  );
}
