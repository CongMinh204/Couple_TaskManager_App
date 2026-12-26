"use client";

import { useRef, type PointerEvent } from "react";
import { move, shut } from "@/lib/motion";

/** A sheet follows the finger that holds its top, and leaves when pulled far enough or flicked down. */
export function usePull(off: boolean) {
  const held = useRef<{ from: number; y: number; at: number; speed: number } | null>(null);

  function drop(e: PointerEvent<HTMLElement>) {
    const pull = held.current;
    const dialog = e.currentTarget.closest("dialog");
    if (!pull || !dialog) return;
    held.current = null;
    const down = pull.y - pull.from;
    // A finger that rested before it was lifted did not flick.
    const speed = e.timeStamp - pull.at > 100 ? 0 : pull.speed;
    // It leaves from where the finger let go.
    if (e.type === "pointerup" && (down > 140 || (down > 30 && speed > 0.6))) return shut(dialog);
    const at = dialog.style.translate;
    dialog.style.translate = "";
    if (at) move(dialog, [{ translate: at }, { translate: "0px 0px" }], { duration: 260 });
  }

  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (off || (e.target as Element).closest("button")) return;
      held.current = { from: e.clientY, y: e.clientY, at: e.timeStamp, speed: 0 };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const pull = held.current;
      const dialog = e.currentTarget.closest("dialog");
      if (!pull || !dialog) return;
      pull.speed = (e.clientY - pull.y) / Math.max(1, e.timeStamp - pull.at);
      pull.y = e.clientY;
      pull.at = e.timeStamp;
      const down = e.clientY - pull.from;
      // Upwards it barely gives.
      dialog.style.translate = `0px ${down > 0 ? down : down / 6}px`;
    },
    onPointerUp: drop,
    onPointerCancel: drop,
  };
}
