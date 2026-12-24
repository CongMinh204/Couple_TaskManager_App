"use client";

import { useLayoutEffect, useState } from "react";
import { longDate, numericDate } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { focusDay, useDayCursor } from "@/components/ui/use-day-cursor";
import { monthTitle, sixWeeks, weekdayHeaders } from "@/lib/calendar";
import { daysIn, fitsRange, MOST_YEARS, unitOf } from "@/lib/statistics";
import type { DayRange } from "@/server/dtos/statistics";
import { UNITS } from "./stats-format";

const ENDS = { from: "Từ ngày", to: "Đến ngày" } as const;
type End = keyof typeof ENDS;

/**
 * SC-12 field 4: the first and the last day of the statistics, picked in one month grid: a press is the first day, the
 * next one the last. Days after today have nothing to show.
 */
export function RangePicker({
  start,
  today,
  weekStart,
  onPick,
}: {
  /** The days that are on the screen now. */
  start: DayRange;
  today: string;
  weekStart: number;
  onPick: (range: DayRange) => void;
}) {
  const [range, setRange] = useState(start);
  const [active, setActive] = useState<End>("from");
  const { cursor, setCursor, goBy, gridRef, onKeyDown } = useDayCursor(start.from, weekStart, today);
  useLayoutEffect(() => focusDay(gridRef.current, start.from), [gridRef, start.from]);

  const { from, to } = range;
  const fits = fitsRange(range);
  const month = cursor.slice(0, 7);
  const pick = (day: string) => {
    setCursor(day);
    setActive("to");
    if (active === "from") setRange({ from: day, to: day > to ? day : to });
    // A day before the first one takes its place.
    else setRange(day < from ? { from: day, to } : { from, to: day });
  };
  const arrow = "grid h-9 w-10 place-items-center rounded-lg hover:bg-track disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <>
      <div className="flex gap-2.5">
        {(Object.keys(ENDS) as End[]).map((end) => (
          <button
            key={end}
            type="button"
            aria-pressed={active === end}
            onClick={() => {
              setActive(end);
              setCursor(range[end]);
            }}
            className="m-px flex min-w-0 flex-[1_1_0] flex-col rounded-[10px] border border-outline bg-paper px-3 py-[7px] text-left aria-pressed:m-0 aria-pressed:border-2 aria-pressed:border-ink"
          >
            <span className="text-[12px] leading-4 text-ink-muted">{ENDS[end]}</span>
            <b className="text-[15px] leading-5 font-semibold">{numericDate(range[end])}</b>
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center">
          <button type="button" aria-label="Tháng trước" onClick={() => goBy(-1)} className={arrow}>
            <Icon name="back" size={18} />
          </button>
          <b aria-live="polite" className="flex-1 text-center text-[15px] min-[880px]:text-[14px]">
            {monthTitle(cursor)}
          </b>
          <button type="button" aria-label="Tháng sau" disabled={month >= today.slice(0, 7)} onClick={() => goBy(1)} className={arrow}>
            <Icon name="chevron" size={18} />
          </button>
        </div>
        <div ref={gridRef} role="group" aria-label={monthTitle(cursor)} onKeyDown={onKeyDown} className="grid grid-cols-7 text-center text-[14px]">
          {weekdayHeaders(weekStart).map((h) => (
            <span key={h} className="py-[5px] text-[12px] font-semibold text-ink-muted">
              {h}
            </span>
          ))}
          {sixWeeks(cursor, weekStart).map((day, i) => {
            const isEnd = day === from || day === to;
            const isBetween = from < day && day < to;
            // The days of the range are one band, from the middle of the first day to the middle of the last one.
            const [left, right] = [from < day && day <= to, from <= day && day < to];
            const corners = `${left && i % 7 === 0 ? "rounded-l-lg" : ""} ${right && i % 7 === 6 ? "rounded-r-lg" : ""}`;
            return (
              <button
                key={day}
                type="button"
                data-date={day}
                tabIndex={day === cursor ? 0 : -1}
                disabled={day > today}
                aria-label={longDate(day)}
                aria-pressed={isEnd || isBetween}
                aria-current={day === today ? "date" : undefined}
                onClick={() => pick(day)}
                className={`group relative grid h-[46px] place-items-center rounded-lg disabled:opacity-35 min-[880px]:h-[38px] ${
                  day.startsWith(month) || isEnd || isBetween || day > today ? "" : "opacity-55"
                }`}
              >
                {(left || right) && <span className={`absolute inset-y-[3px] bg-track ${left ? "left-0" : "left-1/2"} ${right ? "right-0" : "right-1/2"} ${corners}`} />}
                <span
                  className={`relative grid size-[42px] place-items-center rounded-full min-[880px]:size-[34px] ${
                    isEnd
                      ? "bg-ink font-bold text-paper"
                      : `group-enabled:group-hover:bg-track ${day === today ? "font-bold shadow-[inset_0_0_0_1.5px_var(--ink)]" : "font-medium"}`
                  }`}
                >
                  {Number(day.slice(8))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <p aria-live="polite" className="flex flex-1 flex-col text-[12px] leading-[17px] text-ink-muted">
          <b className="text-[14px] text-ink">{daysIn(range)} ngày</b>
          {fits ? `mỗi cột là 1 ${UNITS[unitOf(range)]}` : <span className="text-danger">tối đa {MOST_YEARS} năm</span>}
        </p>
        <button
          type="button"
          disabled={!fits}
          onClick={() => onPick(range)}
          className="h-12 rounded-[10px] bg-ink px-5 text-[14px] font-semibold text-paper disabled:opacity-50 min-[880px]:h-10"
        >
          Xem
        </button>
      </div>
    </>
  );
}
