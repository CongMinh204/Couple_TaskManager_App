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
      className="fixed bottom-[calc(var(--tab-bar)+var(--notice))] left-1/2 z-20 -translate-x-1/2 w-max max-w-[calc(100%-32px)] rounded-lg bg-ink px-4 py-3 text-sm font-medium text-on-ink min-[880px]:right-8 min-[880px]:bottom-8 min-[880px]:left-auto min-[880px]:translate-x-0"
    >
      {children}
    </div>
  );
}
