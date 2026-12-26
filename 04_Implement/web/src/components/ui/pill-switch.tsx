"use client";

import { useRef } from "react";
import { useSlidingPill } from "@/hooks/use-motion";

/** One of a few views in a round track; the picked one sits on paper (mockup: Tháng / Tuần, Hẹn giờ / Bấm giờ). */
export function PillSwitch<T extends string>({
  label,
  value,
  options,
  onChange,
  item = "px-3 py-[5px]",
  raised = false,
  from,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  /** Padding of one item; the boards use a few sizes. */
  item?: string;
  /** The week boards lift the picked item off the track. */
  raised?: boolean;
  /** What was picked when this switch was last on screen: the light part slides over from there. */
  from?: T;
}) {
  const group = useRef<HTMLDivElement>(null);
  useSlidingPill(group, value, from === undefined ? undefined : options.findIndex((o) => o.value === from));
  return (
    <div ref={group} role="group" aria-label={label} className="relative isolate inline-flex rounded-full bg-track p-[3px] text-[13px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`relative rounded-full whitespace-nowrap text-ink-muted transition-colors duration-200 before:absolute before:inset-y-0 before:left-0 before:-z-1 before:w-full before:rounded-full aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:before:bg-paper ${item} ${
            raised ? "font-medium aria-pressed:before:shadow-[0_1px_3px_color-mix(in_srgb,var(--shade)_18%,transparent)]" : ""
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
