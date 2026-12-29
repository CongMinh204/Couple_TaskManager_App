"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { useLeaving } from "@/hooks/use-leaving";
import { growFrom, shrink } from "@/lib/motion";

const GAP = 6;
const EDGE = 8;

/** Under the field with the edges at one `side` in line, over it where there is no room, and always inside the window. */
function place(field: HTMLElement, card: HTMLElement, side: "left" | "right" | "beside", least: number | undefined, [right, down]: readonly [number, number]) {
  const at = field.getBoundingClientRect();
  const windowWidth = document.documentElement.clientWidth;
  // Never narrower than before: a filtered list would pull its edge away from under the pointer.
  card.style.minWidth = `${Math.min(Math.max(least ?? at.width, card.offsetWidth), windowWidth - 2 * EDGE)}px`;
  const { offsetWidth: width, offsetHeight: height } = card;
  const lowest = window.innerHeight - EDGE - height;
  const under = at.bottom + GAP + down;
  const over = at.top - GAP - height + down;
  card.style.top = `${under <= lowest ? under : over >= EDGE ? over : Math.max(EDGE, lowest)}px`;
  const left = side === "left" ? at.left : at.right - width;
  card.style.left = `${Math.max(EDGE, Math.min(left, windowWidth - EDGE - width)) + right}px`;
  // To the right of the field, level with it; where there is no room for that, the place above stays.
  if (side === "beside" && at.right + GAP + width <= windowWidth - EDGE) {
    card.style.top = `${at.top + (at.height - height) / 2 + down}px`;
    card.style.left = `${at.right + GAP + right}px`;
  }
}

/** Scrolls the list around an item (its `relative` parent), and nothing else, until the item shows. */
export function reveal(item: HTMLElement | null | undefined, middle = false) {
  const list = item?.offsetParent;
  if (!item || !list) return;
  const over = item.offsetTop - list.scrollTop;
  const under = over + item.offsetHeight - list.clientHeight;
  if (middle) list.scrollTop = item.offsetTop - (list.clientHeight - item.offsetHeight) / 2;
  else if (over < 0) list.scrollTop += over;
  else if (under > 0) list.scrollTop += under;
}

/**
 * The card of the app's own pickers: those of the browser do not follow the palette. It belongs right after its
 * field, so that it is also inside the field's dialog. Esc closes it (`cancel`), and so do a press outside and
 * the focus going elsewhere.
 */
export function Popover({
  field,
  label,
  look = "rounded-xl p-3",
  side = "right",
  minWidth,
  move: [right, down] = [0, 0],
  onClose,
  children,
}: {
  field: RefObject<HTMLElement | null>;
  /** Names the card as a dialog, for pickers that take the focus. */
  label?: string;
  /** Corners of the card and the space inside it. */
  look?: string;
  /** Where its edge is in line with the one of the field, or `beside` it. */
  side?: "left" | "right" | "beside";
  /** Pixels, for a field that is much wider than what the card shows. Otherwise it is at least as wide as its field. */
  minWidth?: number;
  /** Pixels to the right and down from the usual place. */
  move?: readonly [number, number];
  onClose: (cancel: boolean) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(onClose);

  useLayoutEffect(() => {
    const card = ref.current;
    const anchor = field.current;
    if (!card || !anchor) return;
    const move = () => {
      if (anchor.getClientRects().length) place(anchor, card, side, minWidth, [right, down]);
      // The window has got so wide that the screen shows other controls instead.
      else close(false);
    };
    const size = new ResizeObserver(move);
    move();
    size.observe(card);
    window.addEventListener("resize", move);
    window.addEventListener("scroll", move, true);
    return () => {
      // The focus was in the picker: it goes back to the field once the card is gone. (Strict mode runs this
      // while the card stays.)
      if (card.contains(document.activeElement)) queueMicrotask(() => card.isConnected || anchor.focus());
      size.disconnect();
      window.removeEventListener("resize", move);
      window.removeEventListener("scroll", move, true);
    };
  }, [field, side, minWidth, right, down]);

  // After the card has its place.
  useLayoutEffect(() => {
    const card = ref.current;
    if (!card || !field.current) return;
    growFrom(card, field.current);
    return () => card.getAnimations?.().forEach((a) => a.cancel());
  }, [field]);
  // And after the focus went back to the field.
  useLeaving(ref, shrink);

  useEffect(() => {
    const away = (e: Event) => {
      const at = e.target as Node;
      if (!ref.current?.contains(at) && !field.current?.contains(at)) close(false);
    };
    const escape = (e: KeyboardEvent) => {
      // Of two, a list and the menu that it is in, only the inner one.
      if (e.key !== "Escape" || ref.current?.querySelector("[data-popover]")) return;
      // The form around the picker stays open.
      e.preventDefault();
      e.stopPropagation();
      close(true);
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", escape, true);
    };
  }, [field]);

  return (
    <div
      ref={ref}
      data-popover
      role={label ? "dialog" : undefined}
      aria-label={label}
      // Pressing beside the buttons leaves the focus where the keys are read. It would go to the form and close this.
      onMouseDown={(e) => {
        if (!(e.target as Element).closest("button, input")) e.preventDefault();
      }}
      className={`day fixed top-0 left-0 z-30 bg-popover text-left text-[14px] font-normal text-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--ink)_20%,transparent),0_16px_36px_-12px_color-mix(in_srgb,var(--shade)_50%,transparent)] ${look}`}
    >
      {children}
    </div>
  );
}
