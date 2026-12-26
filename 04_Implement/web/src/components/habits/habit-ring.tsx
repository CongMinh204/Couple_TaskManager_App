"use client";

import { useRef } from "react";
import { Icon } from "@/components/ui/icons";
import { useAppear, useChange } from "@/hooks/use-motion";
import { isDue } from "@/lib/habits";
import { move } from "@/lib/motion";
import type { HabitDto } from "@/server/dtos/habit";
import type { HabitColor, HabitIcon } from "@/shared/habit-schema";
import { HABIT_FILL, HABIT_ON } from "./habit-colors";

const DISC: Record<HabitColor, string> = {
  "accent-2": "fill-accent-2",
  accent: "fill-accent",
  ink: "fill-ink",
  muted: "fill-track stroke-ink",
  orange: "fill-label-orange",
  pink: "fill-label-pink",
  purple: "fill-label-purple",
  blue: "fill-label-blue",
  green: "fill-label-green",
  brown: "fill-label-brown",
};

const LINE = 4.5;
const AROUND = 2 * Math.PI * 25.5;
const dash = (length: number) => `${length} ${AROUND}`;

/** A part of the ring in the box of 56 × 56, from the top on. */
interface Arc {
  from?: number;
  length?: number;
}
const circle = (from = 0) => ({ cx: 28, cy: 28, r: 25.5, transform: `rotate(${(360 * from) / AROUND - 90} 28 28)` });

function Bed({ from, length = AROUND }: Arc) {
  return <circle {...circle(from)} strokeDasharray={length < AROUND ? dash(length) : undefined} className="stroke-track" />;
}

/** Checks: the line runs from its start to its length, and back when they are taken away. `after`: ms before it runs. */
function Line({ from, length = AROUND, on, after = 0 }: Arc & { on: boolean; after?: number }) {
  return (
    <circle
      {...circle(from)}
      data-on={on || undefined}
      strokeDasharray={dash(on ? length : 0)}
      style={{ transition: `stroke-dasharray ${after ? 550 : 400}ms var(--ease) ${after}ms, opacity 0s ${on ? after : 320}ms` }}
      className={`stroke-ink ${on ? "" : "opacity-0"}`}
    />
  );
}

/**
 * The icon of a habit, and around it the checks of today: a part of the ring for each one up to a target of 12, else a
 * line that grows. Closed, the day is done; also after more checks than needed (BR-27). Dots stand for a day off, and for
 * a habit that has not started.
 */
export function HabitRing({ habit, today, className }: { habit: HabitDto; today: string; className: string }) {
  const { icon, color, dailyTarget: target, todayCount: count } = habit;
  const done = count >= target;
  const parts = target > 1 && target <= 12 ? target : 0;
  const gap = LINE + (parts <= 8 ? 4 : 3.2);
  const arcs = Array.from({ length: parts }, (_, i) => ({ from: (i * AROUND) / parts + gap / 2, length: AROUND / parts - gap }));
  const off = habit.startDate > today || (!count && !isDue(habit, today));

  const ring = useRef<SVGSVGElement>(null);
  const disc = useRef<SVGGElement>(null);
  const wave = useRef<SVGCircleElement>(null);
  useAppear((wait) => {
    const lines = [...ring.current!.querySelectorAll("[data-on]")];
    lines.forEach((line, i) => {
      // The parts of a closed ring wait under the line that closes it.
      if (parts && done && i < parts) move(line, [{ opacity: 0 }, { opacity: 0 }], { duration: wait + 900 });
      else {
        const frames = [{ strokeDasharray: dash(0), opacity: 0 }, { opacity: 1, offset: 0.02 }, { opacity: 1 }];
        move(line, frames, { duration: parts && !done ? 400 : 700, delay: wait + 200 + (done ? 0 : 45 * i) });
      }
    });
  });
  useChange(count, (was) => {
    if (count < was) return;
    const hop = [{ transform: "none" }, { transform: "translateY(-3px) scale(1.08)", offset: 0.3 }, { transform: "none" }];
    move(disc.current, hop, { duration: 520, easing: "ease-out" });
  });
  useChange(done, () => {
    if (!done) return;
    const spread = [{ transform: "none", opacity: 0.55 }, { transform: "scale(1.32)", opacity: 0 }];
    move(wave.current, spread, { duration: 760, delay: 420, easing: "ease-out", fill: "none" });
  });

  const fade = "transition-opacity duration-300";
  return (
    <svg
      ref={ring}
      viewBox="0 0 56 56"
      fill="none"
      strokeWidth={LINE}
      strokeLinecap="round"
      aria-hidden="true"
      className={`flex-none overflow-visible ${className}`}
    >
      <circle
        cx={28}
        cy={28}
        r={25.5}
        strokeWidth={2}
        strokeDasharray={`0.1 ${AROUND / 36 - 0.1}`}
        className={`stroke-ink-muted ${fade} ${off ? "" : "opacity-0"}`}
      />
      <g className={`${fade} ${off ? "opacity-0" : ""}`}>{parts ? arcs.map((arc) => <Bed key={arc.from} {...arc} />) : <Bed />}</g>
      <circle ref={wave} cx={28} cy={28} r={25.5} strokeWidth={3} className="origin-[28px_28px] stroke-ink opacity-0" />
      {arcs.map((arc, i) => (
        <Line key={arc.from} {...arc} on={i < count} />
      ))}
      {parts ? (
        <Line on={done} from={LINE / 2} after={100} />
      ) : (
        <Line on={count > 0} from={LINE / 2} after={target === 1 ? 100 : 0} length={done ? AROUND : Math.max(0.1, (AROUND * count) / target - LINE)} />
      )}
      <g ref={disc} className="origin-[28px_28px]">
        <circle cx={28} cy={28} r={color === "muted" ? 19.5 : 20} strokeWidth={1} className={DISC[color]} />
        <Icon name={icon} x={16.5} y={16.5} size={23} strokeWidth={1.9} className={HABIT_ON[color]} />
      </g>
    </svg>
  );
}

/** The icon alone on its colour: in the form, and once the habit is archived. */
export function HabitPicture({ icon, color, className }: { icon: HabitIcon; color: HabitColor; className: string }) {
  return (
    <span
      className={`grid flex-none place-items-center rounded-full ${HABIT_FILL[color]} ${HABIT_ON[color]} ${
        color === "muted" ? "border border-ink" : ""
      } ${className}`}
    >
      <Icon name={icon} size={24} />
    </span>
  );
}
