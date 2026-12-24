"use client";

import { useRef, useState, type ReactNode } from "react";
import { useChange } from "@/hooks/use-motion";
import { move } from "@/lib/motion";

/** Opens and closes little by little. While it is closed nothing of it is on the page. */
export function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  const [there, setThere] = useState(open);
  if (open && !there) setThere(true);
  const box = useRef<HTMLDivElement>(null);
  const moving = useRef<Animation>(undefined);

  useChange(open, () => {
    const el = box.current!;
    const { height, opacity, marginTop } = getComputedStyle(el);
    const now = moving.current && { height, opacity, marginTop };
    moving.current?.cancel();
    // Closed it has no gap to what is before it either.
    const gap = `-${getComputedStyle(el.parentElement!).rowGap}`;
    const closed = { height: "0px", opacity: 0, marginTop: gap };
    const opened = { height: getComputedStyle(el).height, opacity: 1, marginTop: "0px" };
    el.style.overflow = "clip";
    // Closed it stays as it is until it is taken off the page.
    const animation = move(el, [now ?? (open ? closed : opened), open ? opened : closed], { duration: 320, fill: "both" });
    const end = () => {
      moving.current = undefined;
      if (!open) return setThere(false);
      animation?.cancel();
      el.style.overflow = "";
    };
    moving.current = animation;
    if (animation) animation.onfinish = end;
    else end();
  });

  return there && <div ref={box}>{children}</div>;
}
