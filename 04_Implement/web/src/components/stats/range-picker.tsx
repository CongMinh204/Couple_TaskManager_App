"use client";

import { useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { longDate, numericDate } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { focusDay, useDayCursor } from "@/components/ui/use-day-cursor";
import { monthRange, monthTitle, sixWeeks, twelveYears, weekdayHeaders, yearMonths } from "@/lib/calendar";
import { daysIn, fitsRange, MOST_YEARS, takeWhole, unitOf } from "@/lib/statistics";
import type { DayRange } from "@/server/dtos/statistics";
import { UNITS } from "./stats-format";

const ENDS = { from: "Từ ngày", to: "Đến ngày" } as const;
type End = keyof typeof ENDS;

/** What there is to press, how many months one of them has (a day has none), and what the arrows turn. */
const PANES = {
  days: { cellMonths: 0, page: "Tháng" },
  months: { cellMonths: 1, page: "Năm" },
  years: { cellMonths: 12, page: "12 năm" },
} as const;
type Pane = keyof typeof PANES;

/** What shows the months, or the years, in place of the days. */
const SWITCHES = [
  // As wide as "Tháng 12", so that the year stays where it is.
  { shows: "months", name: "tháng", width: "min-w-[108px] min-[880px]:min-w-[100px]" },
  { shows: "years", name: "năm", width: "" },
] as const;

const isIn = (day: string, { from, to }: DayRange) => from <= day && day <= to;

/**
 * SC-12 field 4: the first and the last day of the statistics, picked in one month grid: a press is the first day, the
 * next one the last. The month and the year over it show twelve of them to press: that takes a whole one. What is after
 * today has nothing to show.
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
  const [pane, setPane] = useState<Pane>("days");
  const { cellMonths, page } = PANES[pane];
  const { cursor, setCursor, inMonths, goBy, gridRef, onKeyDown } = useDayCursor(start.from, weekStart, today, cellMonths);
  useLayoutEffect(() => focusDay(gridRef.current, start.from), [gridRef, start.from]);

  const { from, to } = range;
  const fits = fitsRange(range);
  const [year, month] = cursor.split("-");
  const pick = (day: string) => {
    setCursor(day);
    setActive("to");
    if (active === "from") setRange({ from: day, to: day > to ? day : to });
    // A day before the first one takes its place.
    else setRange(day < from ? { from: day, to } : { from, to: day });
  };
  /** After a year come its months, after a month its days: someone may want only a part. */
  const take = (whole: DayRange, day: string) => {
    flushSync(() => {
      setRange(takeWhole(range, whole, active, today));
      setCursor(day);
      setPane(pane === "years" ? "months" : "days");
    });
    // The pressed button is gone.
    focusDay(gridRef.current, day);
  };

  const twelve = pane === "years" ? twelveYears(cursor, today) : yearMonths(cursor);
  const here = twelve.findIndex((whole) => isIn(cursor, whole));
  const title = {
    days: monthTitle(cursor),
    months: `Các tháng của năm ${year}`,
    years: `Các năm ${twelve[0].from.slice(0, 4)} – ${twelve[11].to.slice(0, 4)}`,
  }[pane];
  const isLast = (pane === "days" ? monthRange(cursor) : twelve[11]).to >= today;
  const turn = (by: 1 | -1) => goBy(by * (12 * cellMonths || 1));

  const arrow = "grid h-9 w-10 place-items-center rounded-lg hover:bg-popover-track disabled:opacity-30 disabled:hover:bg-transparent";
  const ring = "font-bold shadow-[inset_0_0_0_1.5px_var(--ink)]";
  const darker = "transition-[filter] duration-[120ms] enabled:hover:brightness-94";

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
              setPane("days");
            }}
            className="m-px flex min-w-0 flex-[1_1_0] flex-col rounded-[10px] border border-outline bg-paper px-3 py-[7px] text-left aria-pressed:m-0 aria-pressed:border-2 aria-pressed:border-ink"
          >
            <span className="text-[12px] leading-4 text-ink-muted">{ENDS[end]}</span>
            <b className="text-[15px] leading-5 font-semibold">{numericDate(range[end])}</b>
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-0.5">
        <div className="flex h-10 items-center min-[880px]:h-9">
          <button type="button" aria-label={`${page} trước`} onClick={() => turn(-1)} className={arrow}>
            <Icon name="back" size={18} />
          </button>
          <span aria-live="polite" className="sr-only">
            {title}
          </span>
          <div className="flex flex-1 justify-center gap-2 text-[15px] min-[880px]:gap-1.5 min-[880px]:text-[14px]">
            {SWITCHES.map(({ shows, name, width }) => {
              const text = shows === "months" ? `Tháng ${Number(month)}` : year;
              return (
                <button
                  key={shows}
                  type="button"
                  aria-label={`Chọn ${name}, đang là ${text.toLowerCase()}`}
                  aria-expanded={pane === shows}
                  onClick={() => setPane(pane === shows ? "days" : shows)}
                  className={`group flex h-9 items-center justify-between gap-1 rounded-lg bg-popover-track pr-2 pl-3 font-bold whitespace-nowrap aria-expanded:shadow-[inset_0_0_0_1.5px_var(--ink)] min-[880px]:h-8 min-[880px]:pr-[7px] min-[880px]:pl-2.5 ${darker} ${width}`}
                >
                  {text}
                  <Icon name="down" size={14} className="flex-none transition-transform duration-200 group-aria-expanded:rotate-180" />
                </button>
              );
            })}
          </div>
          <button type="button" aria-label={`${page} sau`} disabled={isLast} onClick={() => turn(1)} className={arrow}>
            <Icon name="chevron" size={18} />
          </button>
        </div>
        {pane === "days" ? (
          <div ref={gridRef} role="group" aria-label={title} onKeyDown={onKeyDown} className="grid animate-[appear_180ms_ease-out] grid-cols-7 text-center text-[14px]">
            {weekdayHeaders(weekStart).map((h) => (
              <span key={h} className="text-[12px] leading-[28px] font-semibold text-ink-muted">
                {h}
              </span>
            ))}
            {sixWeeks(cursor, weekStart).map((day, i) => {
              const isEnd = day === from || day === to;
              const isBetween = from < day && day < to;
              // The days of the range are one band, from the middle of the first day to the middle of the last one. Each
              // reaches a pixel into the next one: where a day ends between two pixels a line would show.
              const [left, right] = [from < day && day <= to, from <= day && day < to];
              const [first, last] = [i % 7 === 0, i % 7 === 6];
              const band = `${left ? "left-0" : "left-1/2"} ${!right ? "right-1/2" : last ? "right-0" : "-right-px"} ${left && first ? "rounded-l-lg" : ""} ${right && last ? "rounded-r-lg" : ""}`;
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
                    day.startsWith(`${year}-${month}`) || isEnd || isBetween || day > today ? "" : "opacity-55"
                  }`}
                >
                  {(left || right) && <span className={`absolute inset-y-[3px] bg-popover-track ${band}`} />}
                  <span
                    className={`relative grid size-[42px] place-items-center rounded-full min-[880px]:size-[34px] ${
                      isEnd
                        ? "bg-ink font-bold text-paper"
                        : day === today
                          ? ring
                          : "font-medium group-enabled:group-hover:shadow-[inset_0_0_0_1.5px_var(--outline)]"
                    }`}
                  >
                    {Number(day.slice(8))}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          // As high as the days, so that nothing moves.
          <div
            key={pane}
            ref={gridRef}
            role="group"
            aria-label={title}
            onKeyDown={onKeyDown}
            className="grid h-[304px] animate-[appear_180ms_ease-out] grid-cols-3 grid-rows-4 gap-2 pt-1.5 text-[14px] min-[880px]:h-[256px] min-[880px]:gap-1.5"
          >
            {twelve.map((whole, i) => {
              const isOff = whole.from > today;
              const isEnd = isIn(from, whole) || isIn(to, whole);
              const isBetween = from < whole.from && whole.to < to;
              const isNow = isIn(today, whole);
              const day = inMonths(cellMonths * (i - here));
              return (
                <button
                  key={whole.from}
                  type="button"
                  data-date={isOff ? undefined : day}
                  tabIndex={i === here ? 0 : -1}
                  disabled={isOff}
                  aria-pressed={isEnd || isBetween}
                  aria-current={isNow ? "date" : undefined}
                  onClick={() => take(whole, day)}
                  className={`grid place-items-center rounded-[10px] disabled:opacity-35 ${darker} ${
                    isEnd
                      ? "bg-ink font-bold text-paper"
                      : isBetween
                        ? "bg-popover-track font-medium"
                        : `bg-surface min-[880px]:bg-paper ${isNow ? ring : "font-medium shadow-[inset_0_0_0_1px_var(--hairline)]"}`
                  }`}
                >
                  {pane === "years" ? whole.from.slice(0, 4) : `Tháng ${i + 1}`}
                </button>
              );
            })}
          </div>
        )}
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
          className={`h-12 rounded-[10px] bg-ink px-5 text-[14px] font-semibold text-paper disabled:opacity-50 min-[880px]:h-10 ${darker}`}
        >
          Xem
        </button>
      </div>
    </>
  );
}
