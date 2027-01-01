import type { Fireworks } from "./fireworks";
import { TINTS } from "./light";
import { blend, ink, PEACH, picture, times, TURNS, type Growth } from "./petals";
import {
  abs,
  any,
  atan2,
  cos,
  dice,
  floor,
  hypot,
  lasting,
  max,
  min,
  mood,
  PI,
  rand,
  random,
  round,
  sharp,
  sin,
  sizeOf,
  type Point,
} from "./tools";

// Peach blossom, which stands in every house of Hanoi at the New Year.
const gust = (t: number) => max(0, sin(t * 0.29 + 0.6)) ** 4;
const breeze = (t: number, n: number) =>
  0.62 * sin(t * 0.8 + n) + 0.3 * sin(t * 1.83 + n * 2.3) + gust(t) * (0.9 + 0.55 * sin(t * 5.2 + n * 3));
/** A line through all points, bent softly, in pieces of about `step`. */
const bent = (way: Point[], step = 4.5) => {
  const all: number[][] = [];
  for (let i = 0; i < way.length - 1; i++) {
    const [a, b, c, d] = [way[max(0, i - 1)], way[i], way[i + 1], way[min(way.length - 1, i + 2)]];
    const n = max(1, round(hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < n; j++) {
      const q = j / n;
      all.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * q +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * q * q +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * q ** 3),
        ),
      );
    }
  }
  return [...all, way[way.length - 1]];
};

type Twig = [way: Point[], wide: number, on?: number, part?: number];
type Bear = [twig: number, part: number, off: number, what: Growth, r: number, turn?: number, back?: boolean];
/** A branch: its twigs are lines with the width at their foot, and which twig they grow on at which part of it. `bears` is what grows there, `off` pixels to the side, or behind it. */
interface Branch {
  twigs: Twig[];
  bears: Bear[];
}
interface Way {
  /** Where the branch hangs on its canvas. */
  at?: (w: number, h: number) => Point;
  /** How many times as large as the canvas the page shows it. */
  scale: number;
  /** How much it bends, how many petals fall from it at once, and how large they are. */
  flex?: number;
  petals: number;
  size: Point;
  /** How far the light of a burst goes. */
  reach: number;
  /** Petals also come from somewhere else, and go as far down as `low`. */
  from: (w: number, h: number) => Point;
  low: (h: number) => number;
  /** Here the branch itself is painted, before the words, while its petals fall behind them: a part of the same picture. */
  front?: { canvas: HTMLCanvasElement; x: number; y: number; wide: number; tall: number };
}
/** A point of a twig, and how far it has turned there. */
type Dot = [x: number, y: number, lean: number];
interface Loose {
  x: number;
  y: number;
  t: number;
  r: number;
  v: number;
  beat: number;
  at: number;
  swing: number;
  a: number;
  roll: number;
  spin: number;
  push: number;
}

/** A branch that hangs into the picture. The wind bends it from its foot to its tips; now and then a petal comes off, and every burst lights it. */
export class Bough {
  private pen: CanvasRenderingContext2D;
  private twigs: {
    id: number;
    on: number;
    part: number;
    foot: number[];
    parts: { long: number; way: number }[];
    wide: number;
    dots: Dot[];
    rough: number[];
  }[];
  private bears: {
    twig: number;
    part: number;
    off: number;
    what: Growth;
    r: number;
    turn: number;
    back: boolean;
    n: number;
    x: number;
    y: number;
    a: number;
    foot: Point;
  }[];
  private loose: Loose[] = [];
  private wait = 1.5;
  private w = 0;
  private h = 0;
  private k = 0;
  constructor(
    private canvas: HTMLCanvasElement,
    private sky: Fireworks,
    { twigs, bears }: Branch,
    private o: Way,
  ) {
    this.pen = canvas.getContext("2d")!;
    this.twigs = twigs.map(([way, wide, on = -1, part = 0], id) => {
      const p = bent(way);
      const parts: { long: number; way: number }[] = [];
      for (let i = 1; i < p.length; i++) {
        const u = p[i][0] - p[i - 1][0];
        const v = p[i][1] - p[i - 1][1];
        parts.push({ long: hypot(u, v), way: atan2(v, u) });
      }
      return {
        id,
        on,
        part,
        foot: p[0],
        parts,
        wide,
        dots: p.map((): Dot => [0, 0, 0]),
        rough: p.map((_, i) => 0.86 + 0.34 * dice(i * 3 + id * 11)),
      };
    });
    this.bears = bears.map(([twig, part, off, what, r, turn = 0, back = false], n) => ({
      twig,
      part,
      off,
      what,
      r,
      turn,
      back,
      n,
      x: 0,
      y: 0,
      a: 0,
      foot: [0, 0],
    }));
  }
  /** Where everything is now. */
  private bend(t: number) {
    const [dx, dy] = this.o.at?.(this.w, this.h) ?? [0, 0];
    const { flex = 0.012 } = this.o;
    for (const { id, on, part, foot, parts, dots } of this.twigs) {
      let x = foot[0] + dx;
      let y = foot[1] + dy;
      let lean = 0;
      if (on >= 0) {
        const from = this.twigs[on].dots;
        const i = round(part * (from.length - 1));
        [x, y, lean] = from[i];
      }
      dots[0] = [x, y, lean];
      parts.forEach((p, i) => {
        lean += flex * breeze(t - i * 0.05, id * 0.9 + i * 0.07) * (0.35 + i / parts.length);
        x += p.long * cos(p.way + lean);
        y += p.long * sin(p.way + lean);
        dots[i + 1] = [x, y, lean];
      });
    }
    for (const b of this.bears) {
      const { dots, parts } = this.twigs[b.twig];
      const i = min(parts.length - 1, round(b.part * parts.length));
      const [x, y, lean] = dots[i];
      const side = parts[i].way + lean + PI / 2;
      b.x = x + b.off * cos(side);
      b.y = y + b.off * sin(side);
      b.foot = [x, y];
      b.a = b.turn + lean * 1.4 + (0.07 + 0.1 * gust(t)) * sin(t * (1.5 + 0.7 * dice(b.n)) + b.n * 2.1);
    }
  }
  /** The brightest bursts of this moment. */
  private flashes() {
    return this.sky.glows
      .map((g) => ({ g, a: g.light * min(1.15, 0.5 + g.size / 90) }))
      .filter((f) => f.a > 0.03)
      .sort((p, q) => q.a - p.a)
      .slice(0, 4);
  }
  tick(dt: number, t: number) {
    const {
      canvas,
      pen,
      o: { front, scale, reach },
    } = this;
    const [w, h] = sizeOf(canvas);
    if (!w || !h) return;
    const k = sharp(scale, 3);
    if (w !== this.w || h !== this.h || k !== this.k) {
      [this.w, this.h, this.k] = [w, h, k];
      canvas.width = round(w * k);
      canvas.height = round(h * k);
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = "source-over";
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.setTransform(k, 0, 0, k, 0, 0);
    pen.lineCap = pen.lineJoin = "round";
    // On the computer the branch hangs in front of the words of the sidebar, its petals fall behind them
    const wood = front ? front.canvas.getContext("2d")! : pen;
    if (front) {
      const { canvas: c, x, y, wide, tall } = front;
      if (c.width !== round(wide * k)) {
        c.width = round(wide * k);
        c.height = round(tall * k);
      }
      wood.setTransform(1, 0, 0, 1, 0, 0);
      wood.globalAlpha = 1;
      wood.globalCompositeOperation = "source-over";
      wood.clearRect(0, 0, c.width, c.height);
      wood.setTransform(k, 0, 0, k, -x * k, -y * k);
      wood.lineCap = wood.lineJoin = "round";
    }
    this.bend(t);
    const flashes = this.flashes();
    const lit: Lit = (x, y) => {
      let best = 0;
      let tint = 0;
      let sum = 0;
      for (const { g, a } of flashes) {
        const v = a / (1 + ((x - g.x) ** 2 + (y - g.y) ** 2) / reach ** 2);
        sum += v;
        if (v > best) {
          best = v;
          tint = g.tint;
        }
      }
      return [min(1, 1.25 * sum), tint];
    };
    for (const b of this.bears) if (b.back) this.grow(wood, b, t, lit);
    this.wood(wood, lit);
    for (const b of this.bears) if (!b.back) this.grow(wood, b, t, lit);
    if (mood.fireworks) this.fall(dt, t, lit);
  }
  private wood(pen: CanvasRenderingContext2D, lit: Lit) {
    for (const b of this.bears)
      if (abs(b.off) > 1.5) {
        pen.strokeStyle = ink(times(PEACH.bark, b.back ? 0.62 : 0.9));
        pen.lineWidth = 1;
        pen.beginPath();
        pen.moveTo(...b.foot);
        pen.lineTo(b.x, b.y);
        pen.stroke();
      }
    for (const { dots, wide, rough } of this.twigs) {
      const n = dots.length - 1;
      const way = dots.map((d, i) => {
        const a = dots[max(0, i - 1)];
        const b = dots[min(n, i + 1)];
        const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const r = wide * 0.5 * (1 - 0.72 * (i / n)) * rough[i];
        return { x: d[0], y: d[1], u: -((b[1] - a[1]) / l) * r, v: ((b[0] - a[0]) / l) * r };
      });
      const skin = (from: number, to: number) => {
        pen.beginPath();
        way.forEach((p) => pen.lineTo(p.x + p.u * to, p.y + p.v * to));
        for (let i = n; i >= 0; i--) pen.lineTo(way[i].x + way[i].u * from, way[i].y + way[i].v * from);
        pen.closePath();
        pen.fill();
      };
      // The side towards the lamps is the one whose normal looks up and to the left
      const mid = way[n >> 1];
      const up = -(mid.u * 0.5 + mid.v * 0.86) > 0 ? 1 : -1;
      pen.fillStyle = ink(times(PEACH.bark, 0.72));
      skin(-1, 1);
      pen.fillStyle = ink(times(PEACH.bark, 1.25));
      skin(up * -0.35, up);
      pen.fillStyle = ink(blend(PEACH.bark, PEACH.night, 0.42), 0.85);
      skin(up * 0.42, up * 0.82);
      const [a, tint] = lit(mid.x, mid.y);
      if (a > 0.04) {
        pen.globalCompositeOperation = "lighter";
        pen.fillStyle = TINTS[tint];
        pen.globalAlpha = 0.5 * a;
        skin(up * -0.95, up * -0.1);
        pen.globalAlpha = 1;
        pen.globalCompositeOperation = "source-over";
      }
    }
  }
  private grow(pen: CanvasRenderingContext2D, b: Bough["bears"][number], t: number, lit: Lit) {
    const { k } = this;
    const p = picture(b.what);
    const far = b.back;
    pen.save();
    pen.translate(b.x, b.y);
    pen.rotate(b.a);
    if (b.what.startsWith("leaf")) pen.scale(1, 1 - 0.3 * abs(sin(t * 1.3 + b.n)));
    p.draw(pen, far ? p.dim : p.night, b.r, k);
    const [a, tint] = lit(b.x, b.y);
    if (a > 0.03) {
      pen.globalCompositeOperation = "lighter";
      pen.globalAlpha = a * (far ? 0.55 : 1);
      p.draw(pen, p.tinted(tint), b.r, k);
    }
    pen.restore();
  }
  /** Petals come off, swing from side to side and turn over on their way down. */
  private fall(dt: number, t: number, lit: Lit) {
    const {
      pen,
      loose,
      w,
      h,
      k,
      o: { petals, size, from, low },
    } = this;
    const end = low(h);
    if (dt && (this.wait -= dt * (1 + 2.5 * gust(t))) < 0 && loose.length < petals) {
      const b = any(this.bears.filter((v) => !/bud|leaf/.test(v.what)));
      const [x, y] = random() < 0.4 ? from(w, h) : [b.x + rand(-4, 4), b.y + rand(-2, 5)];
      loose.push({
        x,
        y,
        t: 0,
        r: rand(...size),
        v: rand(13, 20),
        beat: rand(1.5, 2.3),
        at: rand(0, 6.3),
        swing: rand(13, 24),
        a: rand(0, 6.3),
        roll: rand(0, TURNS),
        spin: rand(2.4, 5) * any([-1, 1]),
        push: rand(-13, -4),
      });
      this.wait = rand(0.7, 2.4);
    }
    for (let i = loose.length - 1; i >= 0; i--) {
      const p = loose[i];
      p.t += dt;
      p.at += p.beat * dt;
      const wind = breeze(t, 1);
      p.x += (p.push * (0.6 + 0.8 * max(0, wind)) + p.swing * cos(p.at)) * dt;
      p.y += p.v * (0.55 + 0.75 * abs(cos(p.at)) - 0.25 * gust(t)) * dt;
      p.roll += p.spin * (0.6 + 0.7 * abs(cos(p.at))) * dt;
      p.a += 0.7 * sin(p.at) * dt;
      if (p.y > end + 6 || p.x < -10 || p.x > w + 24) {
        loose.splice(i, 1);
        continue;
      }
      const pic = turned(p.roll);
      const seen = min(1, p.t * 3, max(0, (end - p.y) / 16));
      pen.save();
      pen.translate(p.x, p.y);
      pen.rotate(p.a + 0.5 * sin(p.at));
      pen.globalAlpha = seen;
      pic.draw(pen, pic.night, p.r, k);
      const [a, tint] = lit(p.x, p.y);
      if (a > 0.03) {
        pen.globalCompositeOperation = "lighter";
        pen.globalAlpha = seen * a;
        pic.draw(pen, pic.tinted(tint), p.r, k);
      }
      pen.restore();
    }
  }
}
/** How much light falls on a place, and of which colour. */
type Lit = (x: number, y: number) => [strong: number, tint: number];
const turned = (roll: number) => picture(((floor(roll) % TURNS) + TURNS) % TURNS);

interface Bit {
  x: number;
  y: number;
  v: number;
  r: number;
  a: number;
  at: number;
  beat: number;
  swing: number;
  roll: number;
  spin: number;
  see: number;
}
/** Pale petals that sink behind a page. */
export class Petals {
  private pen: CanvasRenderingContext2D;
  private bits: Bit[] = [];
  private w = 0;
  private h = 0;
  private k = 0;
  constructor(private canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext("2d")!;
  }
  private bit(anywhere: boolean): Bit {
    const near = random();
    return {
      x: rand(-0.05, 1.05) * this.w,
      y: anywhere ? rand(0, this.h) : -14,
      v: 11 + 11 * near,
      r: 7 + 4.8 * near,
      a: rand(0, 6.3),
      at: rand(0, 6.3),
      beat: rand(0.9, 1.6),
      swing: rand(11, 23),
      roll: rand(0, TURNS),
      spin: rand(1.4, 3.4) * any([-1, 1]),
      see: 0.34 + 0.2 * near,
    };
  }
  tick(dt: number, t: number) {
    const { canvas, pen, bits } = this;
    const [w, h] = sizeOf(canvas);
    if (!w || !h) return;
    const k = sharp(1);
    const want = mood.fireworks ? round(w > 600 ? 9 + w / 85 : 11) : 0;
    if (w !== this.w || h !== this.h || k !== this.k) {
      [this.w, this.h, this.k] = [w, h, k];
      canvas.width = round(w * k);
      canvas.height = round(h * k);
      bits.length = 0;
    }
    while (bits.length < want) bits.push(this.bit(true));
    bits.length = min(bits.length, want);
    pen.setTransform(k, 0, 0, k, 0, 0);
    pen.clearRect(0, 0, w, h);
    bits.forEach((b, i) => {
      b.at += b.beat * dt;
      b.x += (4 + 9 * breeze(t, b.r) + b.swing * cos(b.at)) * dt;
      b.y += b.v * (0.6 + 0.7 * abs(cos(b.at))) * dt;
      b.a += 0.5 * sin(b.at) * dt;
      b.roll += b.spin * dt;
      if (b.y > h + 14 || b.x > w + 24 || b.x < -30) bits[i] = this.bit(false);
      pen.setTransform(k, 0, 0, k, k * b.x, k * b.y);
      pen.rotate(b.a + 0.4 * sin(b.at));
      pen.globalAlpha = b.see;
      const p = turned(b.roll);
      p.draw(pen, p.day, b.r, k);
    });
    pen.globalAlpha = 1;
  }
}
/** A sprig for the corner of a button: two flowers, a bud and young leaves, 40 by 40, as the address of a picture. */
export function sprig() {
  const pen = lasting(120);
  pen.scale(3, 3);
  const put = (what: Growth, x: number, y: number, r: number, a = 0) => {
    pen.save();
    pen.translate(x, y);
    pen.rotate(a);
    const p = picture(what);
    p.draw(pen, p.day, r, 3);
    pen.restore();
  };
  pen.strokeStyle = ink(PEACH.bark);
  pen.lineCap = "round";
  pen.lineWidth = 1.5;
  pen.beginPath();
  pen.moveTo(35, 31);
  pen.quadraticCurveTo(28, 21, 13, 11);
  pen.stroke();
  put("leaf", 30, 24, 13, 0.5);
  put("leafThin", 20, 15, 11, -2.5);
  put("budLeft", 10, 10, 7.5);
  put("low", 28, 27.5, 9.5, -0.5);
  put("front", 20.5, 18, 11.5, 0.3);
  return pen.canvas.toDataURL();
}

/** The branch in the corner of the sidebar, and a small one over the picture on a phone. */
export const LARGE: Branch = {
  twigs: [
    [
      [
        [236, -12],
        [221, 8],
        [210, 28],
        [203, 52],
        [192, 74],
        [186, 98],
        [174, 122],
      ],
      4.6,
    ],
    [
      [
        [214, 20],
        [200, 9],
        [184, 10],
        [168, 3],
      ],
      2.4,
      0,
      0.27,
    ],
    [
      [
        [205, 44],
        [216, 62],
        [217, 84],
        [226, 104],
      ],
      2.4,
      0,
      0.43,
    ],
    [
      [
        [190, 78],
        [177, 82],
        [164, 92],
        [150, 93],
      ],
      2.2,
      0,
      0.63,
    ],
    [
      [
        [186, 98],
        [198, 114],
        [198, 136],
      ],
      1.9,
      0,
      0.8,
    ],
  ],
  bears: [
    [0, 0.34, -10, "right", 12.5, 0.2, true],
    [0, 0.66, 9, "high", 11, -0.3, true],
    [2, 0.42, 8, "left", 11, 0.3, true],
    [3, 0.42, -4, "full", 9, 0, true],
    [0, 0.9, -7, "low", 9, 0.2, true],
    [1, 0.98, 0, "leafThin", 13, 3.1],
    [3, 0.98, 0, "leaf", 12, 3],
    [0, 0.99, 0, "leaf", 12.5, 2.1],
    [4, 0.98, 0, "leafThin", 12, 1.7],
    [2, 0.62, -2, "leaf", 12, 0.7],
    [0, 0.5, 2, "leafThin", 12, 2.8],
    [1, 0.95, 2.5, "budLeft", 8, 0.3],
    [1, 0.62, -6, "half", 9, 0.4],
    [1, 0.3, 5, "left", 12, 0.1],
    [0, 0.2, 5, "low", 13, -0.3],
    [0, 0.4, 3, "full", 15.5, 0.2],
    [2, 0.3, -5, "low", 12.5, 0.1],
    [2, 0.7, 2, "right", 12, 0.3],
    [2, 0.97, 0, "budLow", 8, -0.4],
    [0, 0.58, -3, "front", 14.5, 0.5],
    [3, 0.55, 1, "left", 12, -0.2],
    [3, 0.86, -3, "budLeft", 8.5, -0.2],
    [0, 0.77, 3, "right", 12.5, 0.4],
    [4, 0.5, -3, "low", 11, 0],
    [4, 0.92, 2, "budLow", 7.5, 0.2],
    [0, 0.94, 2, "half", 9.5, 0.3],
  ],
};
export const SMALL: Branch = {
  twigs: [
    [
      [
        [398, 26],
        [378, 20],
        [358, 21],
        [338, 14],
        [318, 17],
        [302, 13],
      ],
      3,
    ],
    [
      [
        [362, 21],
        [350, 29],
        [336, 31],
        [326, 36],
      ],
      1.7,
      0,
      0.36,
    ],
    [
      [
        [381, 21],
        [372, 10],
        [358, 5],
      ],
      1.6,
      0,
      0.18,
    ],
  ],
  bears: [
    [0, 0.3, -5, "high", 7.5, 0.1, true],
    [0, 0.66, 5, "right", 7, 0, true],
    [1, 0.98, 0, "leafThin", 9, 2.6],
    [0, 0.98, 0, "leaf", 9, 3.2],
    [2, 0.96, 0, "leafThin", 8.5, 3.5],
    [2, 0.8, 1, "budLeft", 6, 0.5],
    [0, 0.14, 3, "low", 9, 0],
    [2, 0.45, 0, "left", 8, 0.4],
    [0, 0.42, 1, "front", 10, 0.3],
    [1, 0.55, 1, "left", 8.5, -0.2],
    [1, 0.9, 0, "budLow", 5.5, 0.6],
    [0, 0.72, -2, "full", 8.5, 0.2],
    [0, 0.92, 0, "budLeft", 6, 0.1],
  ],
};
