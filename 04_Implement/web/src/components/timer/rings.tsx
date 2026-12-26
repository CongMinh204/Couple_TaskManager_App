import type { ReactNode } from "react";

const AROUND = 754; // 2π × 120

/** The line of the large timer, over the whole of its parent: it empties, and `gone` is the part that is over. */
export function TimeRing({ gone }: { gone: number }) {
  const circle = { cx: 130, cy: 130, r: 120 };
  return (
    <svg viewBox="0 0 260 260" fill="none" strokeWidth={12} aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
      <circle {...circle} className="stroke-track" />
      <circle {...circle} strokeLinecap="round" strokeDasharray={AROUND} strokeDashoffset={AROUND * gone} className="animate-[draw-in_800ms_var(--ease)_backwards] stroke-ink" />
    </svg>
  );
}

/** The part of a session that is left, as on the timer tab but small. */
export function SmallRing({ part, paused = false, children }: { part: number; paused?: boolean; children: ReactNode }) {
  const circle = { cx: 38, cy: 38, r: 34, pathLength: 1 };
  return (
    <span className="relative grid size-[76px] flex-none place-items-center">
      <svg viewBox="0 0 76 76" fill="none" strokeWidth={6} aria-hidden="true" className={`absolute inset-0 size-full -rotate-90 ${paused ? "opacity-50" : ""}`}>
        <circle {...circle} className="stroke-track" />
        <circle {...circle} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - part} className="stroke-ink" />
      </svg>
      <span role="timer" className="relative text-[18px] font-semibold tracking-[-0.02em]">
        {children}
      </span>
    </span>
  );
}
