"use client";

import { useEffect, useRef } from "react";
import { FLAME, FLAME_CORE } from "@/components/ui/icons";
import { useAppear, useChange } from "@/hooks/use-motion";
import { flameCore, flameOutline, sizeCanvas, streakHeat } from "@/lib/flame";
import { burst, isStill, move } from "@/lib/motion";

/** How strongly a flame moves, how fast, and how bright its sparks are. */
interface Burning {
  strength: number;
  pace: number;
  glow: number;
  /** Without it only a dashed outline can be seen. */
  lit: boolean;
}

/** The part of the plane that the drawing has, and the one of the canvas: the tips lick out of it, and sparks fly off. */
const VIEW = { x: 4.9, y: 2, width: 15.6, height: 20 };
const ROOM = { x: 0.9, y: -6, width: 23.6, height: 29 };
const share = (part: number, all: number) => `${(100 * part) / all}%`;
const around = {
  left: share(ROOM.x - VIEW.x, VIEW.width),
  top: share(ROOM.y - VIEW.y, VIEW.height),
  width: share(ROOM.width, VIEW.width),
  height: share(ROOM.height, VIEW.height),
};

/**
 * A flame that moves is painted on a canvas over the drawing, which then goes away: to change the drawing 60 times a
 * second would keep the browser busy with the layout of the page.
 */
class Fire {
  /** Its own time in seconds: each flame is at another point of its movement. */
  private t = 100 * Math.random();
  private now: Omit<Burning, "lit">;
  /** From 0, the dashed outline, to 1. It changes after `lightsAt`. */
  private light: number;
  private lightsAt = 0;
  private drawing: SVGSVGElement;
  private canvas: HTMLCanvasElement;
  private pen: CanvasRenderingContext2D;
  private palette?: string;
  private colors = { dashes: "", line: "", flame: "", core: "", spark: "" };

  constructor(
    box: HTMLElement,
    private goal: Burning,
  ) {
    this.now = { ...goal };
    this.light = goal.lit ? 1 : 0;
    this.drawing = box.querySelector("svg")!;
    this.canvas = box.querySelector("canvas")!;
    this.pen = this.canvas.getContext("2d")!;
  }

  /** Goes over to this, little by little. */
  become(goal: Burning, delay: number) {
    if (goal.lit !== this.goal.lit) this.lightsAt = performance.now() + delay;
    this.goal = goal;
  }

  flare() {
    this.now.strength = this.goal.strength + 0.9;
  }

  burn(seconds: number, time: number) {
    const { now, goal } = this;
    this.t += seconds * now.pace;
    const share = 1 - Math.exp(-3.2 * seconds);
    for (const key of ["strength", "pace", "glow"] as const) now[key] += (goal[key] - now[key]) * share;
    if (time >= this.lightsAt) this.light = Math.min(1, Math.max(0, this.light + (goal.lit ? seconds : -seconds) / 0.15));
    this.paint();
  }

  private paint() {
    const { t, now, light, canvas, pen } = this;
    const height = Math.round(canvas.clientHeight * Math.max(2, devicePixelRatio));
    sizeCanvas(canvas, height, ROOM.width / ROOM.height);
    const scale = height / ROOM.height;
    pen.setTransform(scale, 0, 0, scale, -ROOM.x * scale, -ROOM.y * scale);
    pen.clearRect(ROOM.x, ROOM.y, ROOM.width, ROOM.height);
    pen.lineWidth = 1.5;
    pen.lineJoin = "round";

    const colors = this.look();
    const outline = new Path2D(flameOutline(t, now.strength));
    if (light < 1) {
      pen.globalAlpha = 1 - light;
      pen.strokeStyle = colors.dashes;
      pen.setLineDash([2.6, 2.4]);
      pen.stroke(outline);
      pen.setLineDash([]);
    }
    if (light) {
      pen.globalAlpha = light;
      pen.fillStyle = colors.flame;
      pen.fill(outline);
      pen.strokeStyle = colors.line;
      pen.stroke(outline);
      pen.fillStyle = colors.core;
      pen.fill(new Path2D(flameCore(t, now.strength)));
      pen.fillStyle = colors.spark;
      for (let k = 0; k < 3 && now.glow > 0.01; k++) {
        // Each one rises from the tip, gets smaller and goes out.
        const way = (0.4 * t + k / 3) % 1;
        const x = 12.2 + [-1.8, 2.8, 0.8][k] + 0.9 * Math.sin(7 * way + 2 * k);
        pen.globalAlpha = light * now.glow * Math.min(1, 6 * way) * (1 - way) ** 0.7;
        pen.beginPath();
        pen.arc(x, 6.4 - [0, 2.2, 1][k] - 8.5 * way, 0.95 - 0.57 * way, 0, 2 * Math.PI);
        pen.fill();
      }
    }
    this.drawing.style.visibility = "hidden";
  }

  /** The colours are those of the drawing, in the palette of now. */
  private look() {
    const { palette } = document.documentElement.dataset;
    if (palette !== this.palette) {
      this.palette = palette;
      const [dashes, flame, core, spark] = [...this.drawing.querySelectorAll("path, circle")].map((shape) => getComputedStyle(shape));
      this.colors = { dashes: dashes.stroke, line: flame.stroke, flame: flame.fill, core: core.fill, spark: spark.fill };
    }
    return this.colors;
  }
}

/** The flames that can be seen. One loop moves them all, and rests while there are none. */
const burning = new Set<Fire>();
let running = false;
let last = 0;

/** Flames sway slowly: 30 pictures a second look like 60, and leave the battery half of the work. */
const REST_MS = 20;

function loop(time: number) {
  const seconds = Math.min(0.05, (time - last) / 1000);
  last = time;
  for (const fire of burning) fire.burn(seconds, time);
  running = burning.size > 0;
  if (running) setTimeout(requestAnimationFrame, REST_MS, loop);
}

function kindle(fire: Fire) {
  burning.add(fire);
  if (running) return;
  running = true;
  requestAnimationFrame(loop);
}

const FLARE = [
  { transform: "none" },
  { transform: "scale(0.88, 0.78)", offset: 0.18 },
  { transform: "scale(1.18, 1.36)", offset: 0.46 },
  { transform: "scale(0.97, 0.95)", offset: 0.74 },
  { transform: "none" },
];
const LIGHT = [
  { transform: "none" },
  { transform: "scale(0.4, 0.25)", offset: 0.12 },
  { transform: "scale(1.2, 1.42)", offset: 0.5 },
  { transform: "scale(0.96, 0.94)", offset: 0.76 },
  { transform: "none" },
];

/**
 * The mark of a streak. It always burns: gently on the first day, and stronger with every day up to a month. Sparks
 * rise from it once today is `done`. Without a streak it is a dashed outline that barely moves.
 */
export function Flame({ streak, done, className }: { streak: number; done: boolean; className: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const fire = useRef<Fire>(null);
  const flare = useRef<{ stop: () => void }>(null);
  const lit = streak > 0;
  const heat = streakHeat(streak);
  const strength = lit ? 0.5 + 1.1 * heat : 0.45;
  const pace = lit ? 0.75 + 0.35 * heat : 0.6;
  const glow = lit && done ? 0.55 + 0.45 * heat : 0;

  useEffect(() => {
    const goal = { strength, pace, glow, lit };
    if (fire.current) fire.current.become(goal, lit ? 420 : 140);
    else if (!isStill()) fire.current = new Fire(box.current!, goal);
  }, [strength, pace, glow, lit]);

  useEffect(() => {
    const mine = fire.current;
    if (!mine) return;
    // It burns a little before it can be seen.
    const observer = new IntersectionObserver(([{ isIntersecting }]) => (isIntersecting ? kindle(mine) : burning.delete(mine)), {
      rootMargin: "60px",
    });
    observer.observe(box.current!);
    return () => {
      observer.disconnect();
      burning.delete(mine);
    };
  }, []);

  useAppear((wait) => move(box.current, [{ transform: "scale(0.2)" }, { transform: "none" }], { duration: 760, delay: wait + 200, curve: "spring" }));

  // It flares up when the day is done, after the bar has reached today and with the number that rises.
  useChange(done, () => {
    flare.current?.stop();
    if (!done || !lit) return;
    const jump = move(box.current, streak > 1 ? FLARE : LIGHT, { duration: 950, delay: 360, easing: "ease-in-out" });
    const embers = setTimeout(() => {
      // The page may have been left before the sparks were due.
      if (!box.current) return;
      fire.current?.flare();
      burst(box.current, "embers", 0.8 * box.current.clientHeight);
    }, 540);
    flare.current = {
      stop: () => {
        jump?.cancel();
        clearTimeout(embers);
      },
    };
  });

  return (
    <span ref={box} aria-hidden="true" className={`relative aspect-[15.6/20] flex-none origin-[50%_95%] ${className}`}>
      <svg
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
        strokeWidth={1.5}
        strokeLinejoin="round"
        className="absolute inset-0 size-full overflow-visible"
      >
        <path d={FLAME} strokeDasharray="2.6 2.4" className={`fill-none stroke-ink-muted ${lit ? "opacity-0" : ""}`} />
        <g className={lit ? "" : "opacity-0"}>
          <path d={FLAME} className="fill-(--fire) stroke-(--fire-line)" />
          <path d={FLAME_CORE} className="fill-(--fire-core)" />
          <circle className="fill-(--spark)" />
        </g>
      </svg>
      <canvas style={around} className="absolute" />
    </span>
  );
}
