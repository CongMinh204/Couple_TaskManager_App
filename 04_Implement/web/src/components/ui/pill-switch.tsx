"use client";

import { useRef } from "react";
import { useSlidingPill } from "@/hooks/use-motion";

/** What the picked item of a switch has under it: it slides there (`useSlidingPill`). The track has 4 px around it. */
export const PICKED =
  "rounded-md font-medium text-ink-muted transition-colors duration-150 ease-(--ease) before:absolute before:inset-0 before:-z-1 before:rounded-md aria-pressed:text-ink aria-pressed:before:bg-paper aria-pressed:before:shadow-raised";

/** One of a few views; the picked one sits on paper (mockup: Tháng / Tuần, Hẹn giờ / Bấm giờ). */
export function PillSwitch<T extends string>({
  label,
  value,
  options,
  onChange,
  small = false,
  from,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  /** As high as the small controls beside it. */
  small?: boolean;
  /** What was picked when this switch was last on screen: the light part slides over from there. */
  from?: T;
}) {
  const group = useRef<HTMLDivElement>(null);
  useSlidingPill(group, value, from === undefined ? undefined : options.findIndex((o) => o.value === from));
  return (
    <div ref={group} role="group" aria-label={label} className="relative isolate inline-flex rounded-lg bg-track p-1 text-sm">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`relative px-3 whitespace-nowrap max-[389px]:px-2 ${small ? "h-7" : "h-8"} ${PICKED}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
