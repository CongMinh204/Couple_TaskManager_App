"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { Popover } from "./popover";

/** The commands of a ⋯ button: `menuitem` elements that the arrow keys move between. */
export function Menu({
  field,
  label,
  onClose,
  children,
}: {
  field: RefObject<HTMLElement | null>;
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);

  return (
    <Popover field={field} onClose={onClose}>
      <div
        ref={ref}
        role="menu"
        aria-label={label}
        tabIndex={-1}
        onClick={(e) => {
          if (!(e.target as Element).closest("[role=menuitem]")) return;
          // A dialog that opens now gives the focus back to the button later.
          field.current?.focus();
          onClose();
        }}
        onKeyDown={(e) => {
          const items = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=menuitem]")];
          const at = items.indexOf(document.activeElement as HTMLElement);
          const to = { ArrowDown: at + 1, ArrowUp: Math.max(at, 0) - 1, Home: 0, End: -1 }[e.key];
          if (to === undefined) return;
          e.preventDefault();
          items.at(to % items.length)?.focus();
        }}
        // 6px around the commands: the card has 12.
        className="-m-1.5 w-[184px] outline-none"
      >
        {children}
      </div>
    </Popover>
  );
}
