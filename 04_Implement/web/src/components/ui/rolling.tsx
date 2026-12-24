"use client";

import { useRef } from "react";
import { useAppear, useChange } from "@/hooks/use-motion";
import { isStill, move } from "@/lib/motion";

/** What is drawn over a number while it moves. */
interface Cover {
  /** The number that can be read there now. */
  seen: string;
  lift: () => void;
}

const span = (parent: Element, className: string, text = "") => {
  const el = parent.appendChild(document.createElement("span"));
  el.className = className;
  el.textContent = text;
  return el;
};

const endOf = (a: Animation) => Number(a.effect!.getComputedTiming().endTime);

/** A layer over the number, which is there all the time for those who listen or copy, but not seen. */
function layerOver(box: HTMLElement) {
  const layer = span(box, "absolute inset-y-0 right-0 flex whitespace-pre select-none [clip-path:inset(-0.08em_-1px)]");
  layer.ariaHidden = "true";
  const hidden = box.firstElementChild!.animate({ opacity: 0 }, { fill: "forwards" });
  return {
    layer,
    lift: () => {
      layer.remove();
      hidden.cancel();
    },
  };
}

/** The digits that differ roll: upwards when the number rises. One that is new makes room for itself. */
function roll(box: HTMLElement, from: string, to: string, delay: number): Cover {
  const { layer, lift } = layerOver(box);
  const length = Math.max(from.length, to.length);
  const [was, now] = [from, to].map((text) => text.padStart(length));
  const digits = Array.from({ length }, (_, i) => {
    const place = span(layer, "relative flex-none");
    return { place, old: span(place, "absolute right-0", was[i].trim()), next: span(place, "absolute right-0", now[i].trim()) };
  });
  // The digits of the font are not equally wide.
  const widths = digits.map(({ old, next }) => [old, next].map((el) => el.getBoundingClientRect().width));
  const resize = (el: Element, [before, after]: number[]) =>
    el.animate([{ width: `${before}px` }, { width: `${after}px` }], { duration: 340, delay, fill: "both", easing: "ease-out" });

  const moves = [resize(box, [0, 1].map((k) => widths.reduce((sum, width) => sum + width[k], 0)))];
  const way = parseInt(to) < parseInt(from) ? -120 : 120;
  digits.forEach(({ place, old, next }, i) => {
    moves.push(resize(place, widths[i]));
    if (was[i] === now[i]) return old.remove();
    const away = [{ transform: "none" }, { transform: `translateY(${-way}%)` }];
    moves.push(old.animate(away, { duration: 340, delay, fill: "both", easing: "cubic-bezier(0.3, 0.7, 0.2, 1)" }));
    moves.push(move(next, [{ transform: `translateY(${way}%)` }, { transform: "none" }], { duration: 640, delay, curve: "spring" })!);
  });

  const cover: Cover = {
    seen: from,
    lift: () => {
      clearTimeout(begins);
      moves.forEach((m) => m.cancel());
      lift();
    },
  };
  const begins = setTimeout(() => (cover.seen = to), delay);
  moves.reduce((a, b) => (endOf(b) > endOf(a) ? b : a)).onfinish = cover.lift;
  return cover;
}

/** Counts from 0 to the number, faster at first. What stands after the digits stays. */
function countUp(box: HTMLElement, text: string, wait: number): Cover | null {
  const [, digits, rest] = /^(\d*)(.*)$/.exec(text)!;
  const goal = Number(digits);
  if (!goal) return null;
  const { layer, lift } = layerOver(box);
  const starts = performance.now() + wait;
  const duration = 450 + Math.min(550, 30 * goal);
  let frame = 0;
  const cover: Cover = {
    seen: "",
    lift: () => {
      cancelAnimationFrame(frame);
      lift();
    },
  };
  const step = (time: number) => {
    const share = Math.min(1, Math.max(0, (time - starts) / duration));
    const seen = `${Math.round(goal * (1 - (1 - share) ** 3))}${rest}`;
    if (seen !== cover.seen) layer.textContent = cover.seen = seen;
    if (share === 1) lift();
    else frame = requestAnimationFrame(step);
  };
  step(performance.now());
  return cover;
}

/** A number that rolls to its next value after `delay` ms. With `counts` it counts up from 0 when it appears. */
export function Rolling({ value, delay = 0, counts = false }: { value: string | number; delay?: number; counts?: boolean }) {
  const text = String(value);
  const box = useRef<HTMLSpanElement>(null);
  const cover = useRef<Cover>(null);

  useChange(text, (was) => {
    const from = cover.current?.seen ?? was;
    cover.current?.lift();
    cover.current = from === text || isStill() ? null : roll(box.current!, from, text, delay);
  });
  useAppear((wait) => {
    cover.current?.lift();
    cover.current = counts ? countUp(box.current!, text, wait + 260) : null;
  });

  return (
    <span ref={box} className="relative inline-block whitespace-nowrap">
      <span>{text}</span>
    </span>
  );
}
