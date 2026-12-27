"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useTexts } from "@/i18n/use-texts";
import { isRefused } from "@/lib/refusal";

const SWIPE = 88;

/** A list row that phones swipe left to show Xóa (UC-08, UC-25). Without `onDelete` it is a plain row. */
export function SwipeRow({
  onDelete,
  onKeyDown,
  className = "",
  content,
  children,
}: {
  onDelete?: () => void;
  onKeyDown?: (e: KeyboardEvent<HTMLLIElement>) => void;
  className?: string;
  /** Classes of the part that slides; once it is `data-open` it must cover the button behind it. */
  content: string;
  children: ReactNode;
}) {
  const t = useTexts();
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; from: number; axis?: "h" | "v" } | null>(null);
  const dragged = useRef(false);

  const onPointerDown = (e: PointerEvent) => {
    if (!onDelete || e.pointerType === "mouse") return;
    drag.current = { x: e.clientX, y: e.clientY, from: dx };
    dragged.current = false;
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (!d.axis) {
      if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) d.axis = "h";
      else if (Math.abs(my) > 8) d.axis = "v";
      if (d.axis === "h") {
        dragged.current = true;
        // One that is open can still be closed.
        if (!d.from && isRefused(e.currentTarget)) drag.current = null;
      }
    }
    if (drag.current?.axis === "h") {
      setDragging(true);
      setDx(Math.max(-SWIPE, Math.min(0, d.from + mx)));
    }
  };
  const onPointerUp = () => {
    if (drag.current?.axis === "h") setDx((v) => (v < -SWIPE / 2 ? -SWIPE : 0));
    drag.current = null;
    setDragging(false);
  };

  return (
    <li className={`group relative overflow-hidden border-t border-hairline ${className}`} onKeyDown={onKeyDown}>
      {onDelete && (
        <button
          type="button"
          tabIndex={dx === 0 ? -1 : 0}
          aria-hidden={dx === 0}
          onClick={onDelete}
          data-changes=""
          className={`absolute inset-y-0 right-0 w-[88px] bg-danger font-semibold text-paper ${dx === 0 ? "invisible" : ""}`}
        >
          {t.common.delete}
        </button>
      )}
      <div
        data-open={dx !== 0 || undefined}
        className={`relative flex transition-transform duration-200 ease-[var(--ease)] [touch-action:pan-y] ${content}`}
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, transitionDuration: dragging ? "0ms" : undefined }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          if (dragged.current) {
            e.preventDefault();
            e.stopPropagation();
            dragged.current = false;
          }
        }}
      >
        {children}
      </div>
    </li>
  );
}
