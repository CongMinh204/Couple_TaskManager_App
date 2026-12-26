"use client";

import { useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { Popover } from "@/components/ui/popover";
import { CloseButton, Floating, POPUP_PLACE } from "@/components/ui/popup";
import { useSettings } from "@/hooks/use-account";
import { useSlidingPill } from "@/hooks/use-motion";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useTexts } from "@/i18n/use-texts";
import { barRanges } from "@/lib/statistics";
import { localDate } from "@/lib/task-groups";
import type { DayRange, StatSpan } from "@/server/dtos/statistics";
import { RangePicker } from "./range-picker";
import { PERIODS, rangeText } from "./stats-format";

/** SC-12 field 4: three periods up to today, and days that someone picks. `timeZone`: whose days these are. */
export function SpanPills({ span, timeZone, onChange }: { span: StatSpan; timeZone: string; onChange: (span: StatSpan) => void }) {
  const t = useTexts();
  const computer = useMediaQuery("(min-width: 880px)");
  const weekStart = useSettings().data?.settings.weekStart ?? 1;
  /** What day it is, while days are picked. */
  const [picking, setPicking] = useState<string>();
  const field = useRef<HTMLButtonElement>(null);
  const title = useId();
  const own = "period" in span ? undefined : span;
  const days = own && rangeText(t, own, picking ?? localDate(new Date(), timeZone));
  const buttons = useRef<HTMLDivElement>(null);
  useSlidingPill(buttons, picking || !("period" in span) ? "own" : span.period);

  const pick = ({ from, to }: DayRange) => {
    setPicking(undefined);
    // The range that the picker starts with has its bars, too.
    onChange({ from, to });
  };
  const picker = picking && <RangePicker start={barRanges(span, picking, weekStart)} today={picking} weekStart={weekStart} onPick={pick} />;
  const pill =
    "relative flex flex-auto items-center justify-center rounded-full px-3 py-[5px] text-ink-muted transition-colors duration-200 before:absolute before:inset-y-0 before:left-0 before:-z-1 before:w-full before:rounded-full aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:before:bg-paper max-[389px]:px-2 max-[339px]:px-1.5";

  return (
    <div
      role="group"
      aria-label={t.stats.span}
      className="flex rounded-full bg-track p-[3px] text-[13px] whitespace-nowrap max-[339px]:text-[12px]"
    >
      <div ref={buttons} className="relative isolate flex flex-auto">
        {PERIODS.map((period) => (
          <button key={period} type="button" aria-pressed={!picking && "period" in span && span.period === period} onClick={() => onChange({ period })} className={pill}>
            {t.stats.periods[period]}
          </button>
        ))}
        <button
          ref={field}
          type="button"
          aria-pressed={!!own || !!picking}
          aria-haspopup="dialog"
          aria-expanded={!!picking}
          onClick={() => setPicking(picking ? undefined : localDate(new Date(), timeZone))}
          className={`${pill} gap-[5px] pl-2.5!`}
        >
          {/* Days with their years need its room on phones. */}
          <Icon name="calendar" size={14} className={days && days.length > 13 ? "max-[439px]:hidden" : ""} />
          {days ?? t.stats.custom}
        </button>
      </div>
      {picker &&
        (computer ? (
          // The right edge is that of the pills, which have 3 px around them.
          <Popover field={field} label={t.stats.chooseDays} look="flex w-[314px] flex-col gap-2.5 rounded-[13px] p-3.5" move={[2, 6]} onClose={() => setPicking(undefined)}>
            {picker}
          </Popover>
        ) : (
          <Floating labelledBy={title} className={`${POPUP_PLACE} overflow-y-auto`} onClose={() => setPicking(undefined)}>
            <div className="flex flex-col gap-3.5 px-5 pt-5 pb-[max(28px,env(safe-area-inset-bottom))] text-[14px] whitespace-normal">
              <div className="flex items-start gap-2.5">
                <h3 id={title} className="flex-1 text-[22px] leading-[1.3] font-bold tracking-[-0.02em]">
                  {t.stats.chooseDays}
                </h3>
                <CloseButton className="-mt-2 -mr-3 size-11" />
              </div>
              {picker}
            </div>
          </Floating>
        ))}
    </div>
  );
}
