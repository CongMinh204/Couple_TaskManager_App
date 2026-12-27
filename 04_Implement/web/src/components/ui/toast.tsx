"use client";

import { useEffect, useEffectEvent, type ReactNode } from "react";

/** A message over the bottom of the screen that leaves by itself (boards "Offline"). One too long for a phone has two lines. */
export function Toast({ onDone, children }: { onDone: () => void; children: ReactNode }) {
  const done = useEffectEvent(onDone);
  useEffect(() => {
    const timer = setTimeout(() => done(), 4000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div
      role="status"
      className="fixed bottom-[calc(var(--tab-bar)+10px)] left-1/2 z-20 -translate-x-1/2 w-max max-w-[calc(100%-36px)] rounded-lg bg-ink px-3.5 py-2.5 text-[13px] font-medium text-on-ink min-[880px]:right-7 min-[880px]:bottom-7 min-[880px]:left-auto min-[880px]:translate-x-0 min-[880px]:px-4 min-[880px]:py-[11px]"
    >
      {children}
    </div>
  );
}
