"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { longDate, numericDate } from "@/components/tasks/task-format";
import { addDays, addMonths, monthTitle, sixWeeks, weekdayHeaders, weekRange } from "@/lib/calendar";
import { Icon } from "./icons";
import { PickerField } from "./picker-field";

/** Days that an arrow key moves by. */
const STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

function focusDay(grid: HTMLElement | null, date: string) {
  grid?.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus({ preventScroll: true });
}

function DatePicker({
  value,
  today,
  weekStart,
  onPick,
}: {
  value: string;
  today: string;
  weekStart: number;
  onPick: (date: string) => void;
}) {
  // The day the arrow keys start from; its month is the one on screen.
  const [cursor, setCursor] = useState(value);
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => focusDay(grid.current, value), [value]);

  const onKeyDown = (e: KeyboardEvent) => {
    const week = weekRange(cursor, weekStart);
    const to =
      e.key in STEP
        ? addDays(cursor, STEP[e.key])
        : { PageUp: addMonths(cursor, -1), PageDown: addMonths(cursor, 1), Home: week.from, End: week.to }[e.key];
    if (!to) return;
    e.preventDefault();
    flushSync(() => setCursor(to));
    focusDay(grid.current, to);
  };
  const arrow = "grid size-10 place-items-center rounded-lg hover:bg-track min-[880px]:size-9";

  return (
    <>
      <div className="flex items-center">
        <button type="button" aria-label="Tháng trước" onClick={() => setCursor(addMonths(cursor, -1))} className={arrow}>
          <Icon name="back" size={18} />
        </button>
        <b aria-live="polite" className="flex-1 text-center">
          {monthTitle(cursor)}
        </b>
        <button type="button" aria-label="Tháng sau" onClick={() => setCursor(addMonths(cursor, 1))} className={arrow}>
          <Icon name="chevron" size={18} />
        </button>
      </div>
      <div
        ref={grid}
        role="group"
        aria-label={monthTitle(cursor)}
        onKeyDown={onKeyDown}
        className="grid grid-cols-[repeat(7,40px)] text-center min-[880px]:grid-cols-[repeat(7,36px)]"
      >
        {weekdayHeaders(weekStart).map((h) => (
          <span key={h} className="py-1.5 text-[12px] font-semibold text-ink-muted">
            {h}
          </span>
        ))}
        {sixWeeks(cursor, weekStart).map((d) => (
          <button
            key={d}
            type="button"
            data-date={d}
            tabIndex={d === cursor ? 0 : -1}
            aria-label={longDate(d)}
            aria-pressed={d === value}
            aria-current={d === today ? "date" : undefined}
            onClick={() => onPick(d)}
            className={`h-10 rounded-full min-[880px]:h-9 ${
              d === value
                ? "bg-ink font-bold text-paper"
                : `hover:bg-track ${d === today ? "font-bold shadow-[inset_0_0_0_1.5px_var(--ink)]" : "font-medium"}`
            } ${d.slice(0, 7) === cursor.slice(0, 7) ? "" : "opacity-55"}`}
          >
            {Number(d.slice(8))}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onPick(today)}
        className="mt-2 h-10 w-full rounded-lg bg-track text-[13px] font-semibold min-[880px]:h-9"
      >
        Hôm nay
      </button>
    </>
  );
}

/** A day, picked in a month. */
export function DateField({
  label,
  value,
  today,
  weekStart,
  onChange,
  className,
}: {
  label: string;
  value: string;
  today: string;
  weekStart: number;
  onChange: (date: string) => void;
  className: string;
}) {
  return (
    <PickerField label={label} text={numericDate(value)} className={className}>
      {(close) => (
        <DatePicker
          value={value}
          today={today}
          weekStart={weekStart}
          onPick={(date) => {
            onChange(date);
            close();
          }}
        />
      )}
    </PickerField>
  );
}
