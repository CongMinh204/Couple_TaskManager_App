"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { move as play } from "@/lib/motion";
import { Popover } from "./popover";

/** The commands of a ⋯ button: `menuitem` elements that the arrow keys move between. */
export function Menu({
  field,
  label,
  width = "w-[184px]",
  look = "rounded-xl p-1.5",
  move,
  onClose,
  children,
}: {
  field: RefObject<HTMLElement | null>;
  label: string;
  width?: string;
  /** As for Popover. */
  look?: string;
  move?: readonly [number, number];
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  // The rows follow the card, one after the other.
  useLayoutEffect(() => {
    [...(ref.current?.children ?? [])].forEach((row, i) => {
      play(row, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: i * 18 });
      play(row, [{ transform: "translateY(-6px)" }, { transform: "none" }], { duration: 260, delay: i * 18 });
    });
  }, []);

  return (
    <Popover field={field} look={look} move={move} onClose={onClose}>
      <div
        ref={ref}
        role="menu"
        aria-label={label}
        tabIndex={-1}
        onClick={(e) => {
          // A row with a list of its own leaves the menu open.
          if (!(e.target as Element).closest("[role=menuitem]:not([aria-haspopup])")) return;
          // A dialog that opens now gives the focus back to the button later.
          field.current?.focus();
          onClose();
        }}
        onKeyDown={(e) => {
          // Also the choices and the switches of a menu (menuitemradio, menuitemcheckbox), which leave it open.
          const items = [...e.currentTarget.querySelectorAll<HTMLElement>("[role^=menuitem]")];
          const at = items.indexOf(document.activeElement as HTMLElement);
          const to = { ArrowDown: at + 1, ArrowUp: Math.max(at, 0) - 1, Home: 0, End: -1 }[e.key];
          if (to === undefined) return;
          e.preventDefault();
          items.at(to % items.length)?.focus();
        }}
        className={`outline-none ${width}`}
      >
        {children}
      </div>
    </Popover>
  );
}
