"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useChange } from "@/hooks/use-motion";
import { glideAfter, move } from "@/lib/motion";

/** Comes and goes: what is under it glides, and no height is animated. While it is closed nothing of it is on the page. */
export function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const room = (el: HTMLElement) => el.offsetHeight + (parseFloat(getComputedStyle(el.parentElement!).rowGap) || 0);
  /** Its height while it was there: once it is closed it cannot be measured any more. */
  const last = useRef(0);

  useChange(open, () => {
    const el = box.current!;
    if (open) {
      last.current = room(el);
      move(el, [{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 300 });
    }
    glideAfter(el, open ? -last.current : last.current);
  });
  useLayoutEffect(() => {
    if (open) last.current = room(box.current!);
  });

  return (
    <div ref={box} hidden={!open}>
      {open && children}
    </div>
  );
}
