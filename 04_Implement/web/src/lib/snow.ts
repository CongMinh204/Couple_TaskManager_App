import { isStill } from "./motion";

type Range = readonly [from: number, to: number];
/** Where a star is, and its radius. */
export type Star = readonly [x: number, y: number, r: number];

/** How it snows somewhere. Lengths are in CSS pixels. */
export interface Weather {
  /** Flakes on each 1000 px², at a level of 1. */
  density: number;
  /** The radius of a flake: the nearer it is, the larger, faster and clearer. */
  size: Range;
  /** The part of them that are crystals with six arms, and the radius of these. */
  crystals: number;
  crystalSize: Range;
  speed: number;
  /** The height at which a flake comes to rest and melts, from the place in a canvas of this size. */
  floor?: (x: number, width: number, height: number) => number;
  /** They twinkle behind the snow, and are there without it too. */
  stars?: (width: number, height: number) => Star[];
}
/** How clear the snow is at a place, from 0 to 1: less behind words. */
export type Dim = (x: number, y: number, width: number, height: number) => number;

interface Flake {
  x: number;
  y: number;
  r: number;
  crystal: boolean;
  /** From 0, far away, to 1. */
  near: number;
  /** From 0 to 1 when it was there from the start, and from 1 to 0 while it melts. */
  shown: number;
  life: number;
  /** Its own way to fall and to sway, and how a crystal turns. */
  way: number;
  phase: number;
  turn: number;
  spin: number;
}

const { sin, cos, PI, max, min, random } = Math;
export const between = ([from, to]: Range) => from + random() * (to - from);

const drawings = new Map<string, HTMLCanvasElement>();
/** Each crystal is drawn once, three times as large as it is shown. */
const SHARP = 3;

function crystalDrawing(color: string, r: number): HTMLCanvasElement {
  const key = `${color} ${r}`;
  const known = drawings.get(key);
  if (known) return known;
  const canvas = document.createElement("canvas");
  const side = 2 * (r + 2);
  canvas.width = canvas.height = side * SHARP;
  const pen = canvas.getContext("2d")!;
  pen.scale(SHARP, SHARP);
  pen.translate(side / 2, side / 2);
  pen.strokeStyle = color;
  pen.lineCap = "round";
  pen.lineWidth = max(0.8, r * 0.13);
  pen.beginPath();
  for (let arm = 0; arm < 6; arm++) {
    pen.rotate(PI / 3);
    pen.moveTo(0, 0);
    pen.lineTo(0, -r);
    for (const [at, long] of [[0.45, 0.34], [0.72, 0.22]]) {
      for (const way of [1, -1]) {
        pen.moveTo(0, -r * at);
        pen.lineTo(way * r * long * 0.87, -r * (at + long * 0.5));
      }
    }
  }
  pen.stroke();
  drawings.set(key, canvas);
  return canvas;
}

/** Draws a crystal around the middle of the pen's own plane. `r` is a whole number. */
export function drawCrystal(pen: CanvasRenderingContext2D, color: string, r: number) {
  const drawing = crystalDrawing(color, r);
  const side = drawing.width / SHARP;
  pen.drawImage(drawing, -side / 2, -side / 2, side, side);
}

/** Pixels of a canvas for each CSS pixel: more than two cannot be seen in snow. */
export const sharpness = () => min(2, max(1, devicePixelRatio));

/** The snow on one canvas, in the `color` of its CSS. */
export class Snow {
  dim: Dim = () => 1;
  /** How much falls: 0 is none. */
  private level = 0;
  private pen: CanvasRenderingContext2D;
  private flakes: Flake[] = [];
  /** It has just begun, or the canvas has got larger: the snow is everywhere, instead of coming from above. */
  private fresh = false;
  private color = "";
  private width = 0;
  private height = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private weather: Weather,
  ) {
    this.pen = canvas.getContext("2d")!;
  }

  setLevel(level: number) {
    this.fresh ||= !this.level && level > 0;
    this.level = level;
  }

  get isOver() {
    return !this.level && !this.flakes.length;
  }

  /** Takes the size and the colour that the canvas has now. */
  fit() {
    const { canvas } = this;
    this.color = getComputedStyle(canvas).color;
    const [width, height] = [canvas.clientWidth, canvas.clientHeight];
    if (width === this.width && height === this.height) return;
    this.fresh ||= width > this.width || height > this.height;
    [this.width, this.height] = [width, height];
    canvas.width = Math.round(width * sharpness());
    canvas.height = Math.round(height * sharpness());
    this.fall(isStill() ? 1 : 0, performance.now() / 1000);
  }

  private flake(above: boolean): Flake {
    const { size, crystals, crystalSize } = this.weather;
    const near = random() ** 1.5;
    const crystal = random() < crystals;
    return {
      x: between([-10, this.width + 10]),
      y: between(above ? [-40, -8] : [-10, this.height]),
      r: crystal ? Math.round(between(crystalSize)) : size[0] + (size[1] - size[0]) * near,
      crystal,
      near,
      shown: above ? 1 : 0,
      life: 1,
      way: between([0.6, 1.4]),
      phase: between([0, 2 * PI]),
      turn: between([0, 2 * PI]),
      spin: between([-0.6, 0.6]),
    };
  }

  /** The next picture. `time` is in seconds, and the same for all snow: one wind blows everywhere. */
  fall(seconds: number, time: number) {
    const { pen, flakes, weather, width, height } = this;
    if (!width || !height) return;
    const wanted = Math.round((width * height * weather.density * this.level) / 1000);
    if (this.fresh) while (flakes.length < wanted) flakes.push(this.flake(false));
    this.fresh = false;
    for (let n = 0; n < 3 && flakes.length < wanted; n++) flakes.push(this.flake(true));

    const scale = sharpness();
    const home = () => pen.setTransform(scale, 0, 0, scale, 0, 0);
    home();
    pen.clearRect(0, 0, width, height);
    pen.fillStyle = this.color;
    weather.stars?.(width, height).forEach(([x, y, r], i) => {
      // Every other one twinkles.
      pen.globalAlpha = i % 2 ? 1 : 0.62 + 0.38 * cos(1.85 * time + 1.3 * i);
      pen.beginPath();
      pen.arc(x, y, r, 0, 2 * PI);
      pen.fill();
    });

    const wind = 9 * sin(0.23 * time) + 5 * sin(0.61 * time + 1);
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.shown = min(1, f.shown + 1.4 * seconds);
      const rests = f.y >= (weather.floor?.(f.x, width, height) ?? height + 12);
      if (rests || i >= wanted) f.life -= 1.6 * seconds;
      if (!rests) {
        f.y += weather.speed * (f.crystal ? 20 + 9 * f.way : 15 + 34 * f.near) * f.way * seconds;
        f.x += (wind * (0.4 + f.near) + 13 * cos(time * f.way + f.phase)) * seconds;
        f.turn += f.spin * seconds;
      }
      if (f.x < -14) f.x = width + 12;
      else if (f.x > width + 14) f.x = -12;
      if (f.life <= 0) {
        if (flakes.length > wanted) flakes.splice(i, 1);
        else flakes[i] = this.flake(true);
        continue;
      }
      pen.globalAlpha = f.shown * f.life * (f.crystal ? 0.85 : 0.4 + 0.55 * f.near) * this.dim(f.x, f.y, width, height);
      if (f.crystal) {
        pen.translate(f.x, f.y);
        pen.rotate(f.turn);
        drawCrystal(pen, this.color, f.r);
        home();
      } else {
        pen.beginPath();
        pen.arc(f.x, f.y, f.r, 0, 2 * PI);
        pen.fill();
      }
    }
    pen.globalAlpha = 1;
  }
}

/** The snow that can be seen. One loop moves all of it, and rests while there is none. */
const falling = new Set<Snow>();
let running = false;
let last = 0;

/** With the wait for the screen these are 60 pictures a second, also on one that shows 120: twice the work for nothing. */
const REST_MS = 8;

function loop(time: number) {
  const seconds = min(0.05, (time - last) / 1000);
  last = time;
  for (const snow of falling) {
    snow.fall(seconds, time / 1000);
    if (snow.isOver) falling.delete(snow);
  }
  running = falling.size > 0;
  if (running) setTimeout(requestAnimationFrame, REST_MS, loop);
}

/** Lets it snow, or shows one picture where less motion is asked for. At level 0 it ends once the last flake is gone. */
export function letItSnow(snow: Snow) {
  if (isStill()) return snow.fall(1, performance.now() / 1000);
  falling.add(snow);
  if (running) return;
  running = true;
  requestAnimationFrame(loop);
}

export const stopSnow = (snow: Snow) => falling.delete(snow);
