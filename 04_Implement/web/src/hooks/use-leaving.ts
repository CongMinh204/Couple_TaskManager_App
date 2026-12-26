"use client";

import { useLayoutEffect, type RefObject } from "react";
import { isStill } from "@/lib/motion";

/**
 * What React takes off the page comes back for the time of its way out, out of reach. `out` gets it with the element
 * it was in, and removes it. A dialog that was closed already stays away.
 */
export function useLeaving(ref: RefObject<HTMLElement | null>, out: (el: HTMLElement, parent: Element) => void) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    return () => {
      const parent = el.parentElement;
      const shown = !(el instanceof HTMLDialogElement) || el.open;
      // Lists start at their top again when they are put back.
      const scrolled = [el, ...el.querySelectorAll("*")].filter((n) => n.scrollTop).map((n) => [n, n.scrollTop] as const);
      queueMicrotask(() => {
        // Strict mode runs all this while the element stays where it is.
        if (el.isConnected || !parent?.isConnected || !shown || isStill()) return;
        el.inert = true;
        parent.append(el);
        for (const [n, top] of scrolled) n.scrollTop = top;
        out(el, parent);
      });
    };
  }, [ref, out]);
}
