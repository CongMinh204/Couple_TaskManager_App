"use client";

import { useRef, useState, type ReactNode } from "react";
import { Popover } from "./popover";

/** A value that opens its picker when pressed. The caller gives the look of the closed field. */
export function PickerField({
  label,
  text,
  after,
  className,
  onClose,
  children,
}: {
  label: string;
  text: string;
  /** Shown after the value, like the arrow of the settings. */
  after?: ReactNode;
  className: string;
  /** Closed without a pick: by Esc (`cancel`) or by going elsewhere. */
  onClose?: (cancel: boolean) => void;
  /** The picker; it calls `close` when the value is picked. */
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLButtonElement>(null);
  const leave = (cancel: boolean) => {
    setOpen(false);
    onClose?.(cancel);
  };
  return (
    <>
      <button
        ref={field}
        type="button"
        aria-label={`${label}: ${text}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? leave(false) : setOpen(true))}
        className={className}
      >
        {text}
        {after}
      </button>
      {open && (
        <Popover field={field} label={label} onClose={leave}>
          {children(() => setOpen(false))}
        </Popover>
      )}
    </>
  );
}
