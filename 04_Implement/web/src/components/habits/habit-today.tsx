"use client";

import { useRef, type MouseEvent } from "react";
import { Icon } from "@/components/ui/icons";
import { Rolling } from "@/components/ui/rolling";
import { useTexts } from "@/i18n/use-texts";
import { isDue } from "@/lib/habits";
import { move } from "@/lib/motion";
import type { HabitDto } from "@/server/dtos/habit";
import { HabitRing } from "./habit-ring";
import { Tick } from "./tick";

const appear = "animate-[appear_300ms_ease-out]";

/** What is said about today: SC-09 field 2. */
export function TodayWords({ habit, today }: { habit: HabitDto; today: string }) {
  const t = useTexts();
  const { startDate, dailyTarget, todayCount, unit, isDoneToday } = habit;
  if (startDate > today) return t.habits.startsOn(t.dates.dayMonth(startDate));
  if (isDoneToday && dailyTarget === 1) return <b className={`text-ink ${appear}`}>{t.habits.doneToday}</b>;
  if (!todayCount && !isDue(habit, today)) return t.habits.offToday;
  if (dailyTarget === 1) return t.habits.openToday;
  return (
    <>
      {isDoneToday ? (
        <>
          <b className={`text-ink ${appear}`}>{t.habits.done}</b> ·
        </>
      ) : (
        t.habits.todaySoFar
      )}{" "}
      <span className={isDoneToday ? "" : "font-bold text-ink"}>
        <Rolling value={`${todayCount}/${dailyTarget}`} />
      </span>{" "}
      {unit}
    </>
  );
}

const button =
  "relative grid flex-none place-items-center rounded-xl transition-[scale] duration-500 ease-(--spring) active:scale-[0.86] active:duration-[80ms] disabled:pointer-events-none disabled:opacity-[.42]";
const outline = <span className="absolute inset-0 rounded-xl border-[1.5px] border-outline" />;

/** "+1" rises from the button that was pressed. */
function countOne({ currentTarget }: MouseEvent) {
  const sign = document.createElement("span");
  sign.ariaHidden = "true";
  sign.textContent = "+1";
  sign.className = "pointer-events-none absolute top-0.5 left-1/2 z-10 text-[13px] font-bold";
  const rise = move(
    currentTarget.appendChild(sign),
    [{ transform: "translate(-50%, 0)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "translate(-50%, -32px)", opacity: 0 }],
    { duration: 760, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
  );
  if (rise) rise.onfinish = () => sign.remove();
  else sign.remove();
}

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
  const t = useTexts();
  const once = dailyTarget === 1;
  const doneAt = useRef(0);
  function press(event: MouseEvent) {
    if (!isDoneToday) {
      if (!once && todayCount + 1 === dailyTarget) doneAt.current = Date.now();
      if (!once) countOne(event);
      onCheck(1);
    } else if (Date.now() - doneAt.current > SETTLE_MS) onCheck(once ? -todayCount : -1);
  }
  return (
    <button
      type="button"
      aria-label={`${once ? t.habits.doneToday : isDoneToday ? t.habits.undoLast : t.habits.oneMore}: ${name}`}
      aria-pressed={once ? isDoneToday : undefined}
      disabled={disabled}
      data-changes=""
      onClick={press}
      className={`${button} ${className}`}
    >
      {outline}
      <Icon
        name={once ? "check" : "plus"}
        className={`transition-[scale,rotate,opacity] ease-(--ease) ${
          isDoneToday ? `scale-[0.3] opacity-0 duration-150 ${once ? "" : "rotate-90"}` : "duration-300"
        }`}
      />
      {/* The colour spreads from the middle. */}
      <span
        className={`absolute inset-0 rounded-xl bg-ink transition-[clip-path] duration-[380ms] ease-(--ease) ${
          isDoneToday ? "[clip-path:circle(75%)]" : "[clip-path:circle(0%)]"
        }`}
      />
      <Tick done={isDoneToday} after={160} strokeWidth={2.2} className="absolute text-paper" />
    </button>
  );
}

/** SC-11: the checks of today under the days of the month. Here more of them than needed can be added. */
export function TodayRow({ habit, today, onCheck }: { habit: HabitDto; today: string; onCheck: (delta: number) => void }) {
  const t = useTexts();
  const { name, dailyTarget, todayCount, unit, isDoneToday } = habit;
  const counting = dailyTarget > 1;
  const step = (label: string, icon: "minus" | "plus", delta: 1 | -1) => (
    <button
      type="button"
      aria-label={`${label}: ${name}`}
      disabled={todayCount + delta < 0}
      onClick={(event) => {
        if (delta > 0) countOne(event);
        onCheck(delta);
      }}
      className={`${button} size-11`}
    >
      {outline}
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
              {t.habits.today}{" "}
              <b className="ml-1.5 text-[15px] text-ink">
                <Rolling value={`${todayCount}/${dailyTarget}`} />
              </b>{" "}
              {unit}
            </span>
            {isDoneToday && <b className={`text-[12px] text-ink ${appear}`}>{t.habits.done}</b>}
          </>
        ) : (
          <span>
            <TodayWords habit={habit} today={today} />
          </span>
        )}
      </p>
      {counting ? (
        <span data-changes="" className="flex gap-2">
          {step(t.habits.oneLess, "minus", -1)}
          {step(t.habits.oneMore, "plus", 1)}
        </span>
      ) : (
        <CheckButton habit={habit} onCheck={onCheck} />
      )}
    </div>
  );
}
