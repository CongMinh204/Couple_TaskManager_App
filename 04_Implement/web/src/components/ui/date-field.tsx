"use client";

import { useLayoutEffect } from "react";
import { useTexts } from "@/i18n/use-texts";
import { sixWeeks, weekdayHeaders } from "@/lib/calendar";
import { Icon } from "./icons";
import { PickerField } from "./picker-field";
import { focusDay, useDayCursor } from "./use-day-cursor";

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
  const t = useTexts();
  const { cursor, goBy, gridRef, onKeyDown } = useDayCursor(value, weekStart);
  useLayoutEffect(() => focusDay(gridRef.current, value), [gridRef, value]);
  const arrow = "grid size-10 place-items-center rounded-lg hover:bg-track min-[880px]:size-9";

  return (
    <>
      <div className="flex items-center">
        <button type="button" aria-label={t.dates.previousMonth} onClick={() => goBy(-1)} className={arrow}>
          <Icon name="back" />
        </button>
        <b aria-live="polite" className="flex-1 text-center">
          {t.dates.month(cursor)}
        </b>
        <button type="button" aria-label={t.dates.nextMonth} onClick={() => goBy(1)} className={arrow}>
          <Icon name="chevron" />
        </button>
      </div>
      <div
        ref={gridRef}
        role="group"
        aria-label={t.dates.month(cursor)}
        onKeyDown={onKeyDown}
        className="grid grid-cols-[repeat(7,40px)] text-center min-[880px]:grid-cols-[repeat(7,36px)]"
      >
        {weekdayHeaders(weekStart, t.dates.weekdays).map((h) => (
          <span key={h} className="py-2 text-xs text-ink-muted">
            {h}
          </span>
        ))}
        {sixWeeks(cursor, weekStart).map((d) => (
          <button
            key={d}
            type="button"
            data-date={d}
            tabIndex={d === cursor ? 0 : -1}
            aria-label={t.dates.long(d)}
            aria-pressed={d === value}
            aria-current={d === today ? "date" : undefined}
            onClick={() => onPick(d)}
            className={`h-10 rounded-lg min-[880px]:h-9 ${
              d === value
                ? "bg-ink font-medium text-paper"
                : `hover:bg-track ${d === today ? "font-medium shadow-[inset_0_0_0_1px_var(--ink)]" : "font-normal"}`
            } ${d.slice(0, 7) === cursor.slice(0, 7) ? "" : "opacity-55"}`}
          >
            {Number(d.slice(8))}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onPick(today)}
        className="mt-2 h-10 w-full rounded-lg bg-track text-sm font-medium min-[880px]:h-9"
      >
        {t.common.today}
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
  const t = useTexts();
  return (
    <PickerField label={label} text={t.dates.numeric(value)} className={className}>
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
