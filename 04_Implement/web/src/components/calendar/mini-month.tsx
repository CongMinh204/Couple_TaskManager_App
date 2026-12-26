"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icons";
import { useTexts } from "@/i18n/use-texts";
import { addMonths, monthWeeks, weekdayHeaders } from "@/lib/calendar";

/** The small month under the sidebar's tabs: shows which week is on screen and jumps to another (mockup "Web · Lịch tuần"). */
export function MiniMonth({
  days,
  today,
  weekStart,
  onPick,
}: {
  /** The week on screen. */
  days: string[];
  today: string;
  weekStart: number;
  onPick: (day: string) => void;
}) {
  const t = useTexts();
  // The month stays where the arrows left it until another week is on screen.
  const [turned, setTurned] = useState({ week: days[0], months: 0 });
  const months = turned.week === days[0] ? turned.months : 0;
  const month = addMonths(days.includes(today) ? today : days[0], months);
  const cells = monthWeeks(month, weekStart);
  const turn = (step: number) => setTurned({ week: days[0], months: months + step });
  const arrow = "grid size-7 place-items-center";

  return (
    // How far down it goes: the sidebar keeps its landscape under it.
    <section aria-label={t.calendar.smallMonth} data-weeks={Math.max(5, cells.length / 7)}>
      <div className="flex items-center text-[13px] font-semibold">
        <span className="flex-1 pl-1">{t.dates.month(month)}</span>
        <button type="button" aria-label={t.dates.previousMonth} onClick={() => turn(-1)} className={arrow}>
          <Icon name="back" size={16} />
        </button>
        <button type="button" aria-label={t.dates.nextMonth} onClick={() => turn(1)} className={arrow}>
          <Icon name="chevron" size={16} />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px]">
        {weekdayHeaders(weekStart, t.dates.weekdays).map((h) => (
          <span key={h} className="py-1 text-ink-muted">
            {h}
          </span>
        ))}
        {cells.map((d) => (
          <button
            key={d}
            type="button"
            aria-label={t.dates.long(d)}
            aria-current={d === today ? "date" : undefined}
            onClick={() => onPick(d)}
            className={`h-[26px] rounded-md text-[12px] font-medium ${
              d === today ? "bg-ink text-paper" : days.includes(d) ? "bg-[color-mix(in_srgb,var(--ink)_22%,var(--paper))]" : ""
            } ${d.slice(0, 7) === month.slice(0, 7) ? "" : "opacity-55"}`}
          >
            {Number(d.slice(8))}
          </button>
        ))}
      </div>
    </section>
  );
}
