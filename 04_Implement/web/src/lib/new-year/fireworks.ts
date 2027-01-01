import { AMBER, CREAMY, EMBER, film, GOLDEN, HEAT, ROSY, RUBY, SILVER, VIOLET } from "./light";
import {
  any,
  ceil,
  cos,
  exp,
  floor,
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
  sqrt,
  still,
  type Point,
} from "./tools";

/** Like `dice`, for what flickers. */
export const cast = (n: number) => {
  const v = sin(n * 78.233 + 1.7) * 43758.5453;
  return v - floor(v);
};
export const bell = () => random() + random() + random() - 1.5;
// Shapes that stars can stand in, one unit wide
const even = (at: (q: number) => Point, n: number): Point[] => {
  const all = Array.from({ length: 241 }, (_, i) => at(i / 240));
  const way = [0];
  for (let i = 1; i < 241; i++) way.push(way[i - 1] + sqrt((all[i][0] - all[i - 1][0]) ** 2 + (all[i][1] - all[i - 1][1]) ** 2));
  return Array.from({ length: n }, (_, i) => all[way.findIndex((d) => d >= (i / n) * way[240])]);
};
const heartAt = (a: number): Point => [
  (16 * sin(a) ** 3) / 16.5,
  -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16.5,
];
const starLine = (big: number, small: number, each: number): Point[] => {
  const tips = Array.from({ length: 10 }, (_, i): Point => {
    const r = i % 2 ? small : big;
    const a = (i * PI) / 5;
    return [r * sin(a), -r * cos(a)];
  });
  return tips.flatMap(([x, y], i) => {
    const [u, v] = tips[(i + 1) % 10];
    return Array.from({ length: each }, (_, n): Point => [x + ((u - x) * n) / each, y + ((v - y) * n) / each]);
  });
};
/** One petal of a lotus that leans by `a`: `long` high, `wide` half its width. */
const petalLine = (a: number, long: number, wide: number, n: number) =>
  Array.from({ length: n }, (_, i): Point => {
    const q = (2 * i) / (n - 1);
    const s = q <= 1 ? q : 2 - q;
    const x = (q <= 1 ? -1 : 1) * wide * sin(PI * s ** 0.8) ** 0.9;
    const y = -long * s;
    return [x * cos(a) - y * sin(a), 0.42 + x * sin(a) + y * cos(a)];
  });

/** A light that was thrown into the sky. */
interface Star {
  x: number;
  y: number;
  /** How far it is thrown, and how the air, its weight and the wind treat it. */
  u: number;
  v: number;
  drag: number;
  fall: number;
  wind: number;
  sway: number;
  t: number;
  life: number;
  r: number;
  bright: number;
  seed: number;
  /** Its colour `hue` turns into `then` when `turn` of its life is over. */
  hue: number;
  then: number;
  turn: number;
  /** So many seconds of its way shine behind it. */
  tail: number;
  /** It loses `dust` grains a second, which glow for `burn` seconds in the colour `glow`, spread by `loose` and `drop`. */
  dust: number;
  burn: number;
  glow: number;
  loose: number;
  drop: number;
  bits?: number[];
  /** When it breaks into `parts` that fly as far as `reach`. */
  split: number;
  parts: number;
  reach: number;
  round: boolean;
  ends: boolean;
  strobe: boolean;
  crackle: boolean;
}
const PLAIN = {
  sway: 0,
  dust: 0,
  burn: 0,
  split: 0,
  parts: 0,
  reach: 0,
  round: false,
  ends: false,
  strobe: false,
  crackle: false,
};
/** What is special about a star. `z` tells how near it is, from -1 to 1. */
type Look = Partial<Star> & { z?: number };
/** `ball` throws stars to all sides, `line` in a drawing, `add` one of them. */
type Shell = (hand: {
  add: (u: number, v: number, o: Look) => void;
  ball: (count: number, reach: number, o: Look | (() => Look)) => void;
  line: (points: Point[], o: Look) => void;
  spin: number;
  tint: number;
  other: number;
  size: number;
}) => void;

/** What bursts in the sky. */
const SHELLS = {
  /** A chrysanthemum: every star draws a line of sparks, and the tips change their colour. */
  ball: ({ ball, tint, other, size }) => {
    const gold = tint === GOLDEN || tint === CREAMY;
    ball(104, 1, () => ({
      tail: 0.66,
      dust: 15,
      burn: 0.85,
      glow: gold ? AMBER : tint,
      hue: tint,
      then: gold ? other : CREAMY,
      r: 0.95,
      life: rand(1.7, 2.5),
    }));
    ball(24, 0.4, { hue: other, then: other, tail: 0.1, r: 0.9, life: 1.5, fall: size * 0.12 });
  },
  /** A peony: clear lights without a tail. */
  peony: ({ ball, other }) => {
    ball(96, 1, () => ({ tail: 0.07, r: 1.2, then: other, life: rand(1.5, 2.3) }));
    ball(30, 0.52, { hue: other, then: CREAMY, tail: 0.06, r: 1, life: 1.6 });
  },
  /** A willow: gold that hangs in the sky for long, and falls like rain. */
  willow: ({ ball, size }) =>
    ball(74, 1, () => ({
      hue: GOLDEN,
      then: AMBER,
      glow: AMBER,
      tail: 0.75,
      dust: 19,
      burn: 1.7,
      drag: 1.75,
      fall: size * 0.4,
      life: rand(2.8, 4.3),
      r: 0.8,
      loose: size * 0.03,
    })),
  /** A palm: few thick arms full of sparks. */
  palm: ({ add, ball, spin, size }) => {
    for (let i = 0; i < 12; i++) {
      const a = spin + (i * PI) / 6 + rand(-0.12, 0.12);
      const far = rand(0.72, 1.04);
      add(cos(a) * far, sin(a) * far - 0.18, {
        hue: GOLDEN,
        then: AMBER,
        glow: AMBER,
        tail: 0.8,
        dust: 64,
        burn: 1.35,
        drag: 1.7,
        fall: size * 0.46,
        life: rand(2, 2.8),
        r: 1.8,
        loose: size * 0.08,
      });
    }
    ball(20, 0.3, { hue: CREAMY, then: SILVER, tail: 0.1, strobe: true, life: 2 });
  },
  /** A ball with a ring around it. */
  saturn: ({ ball, line, other }) => {
    const tilt = rand(-0.5, 0.5);
    ball(62, 0.62, { tail: 0.2, dust: 7, burn: 0.45 });
    line(
      Array.from({ length: 44 }, (_, i): Point => {
        const a = (i * PI) / 22;
        const x = 1.25 * cos(a);
        const y = 0.36 * sin(a);
        return [x * cos(tilt) - y * sin(tilt), x * sin(tilt) + y * cos(tilt)];
      }),
      { hue: other, then: other, r: 1.1 },
    );
  },
  heart: ({ line, other }) => {
    line(
      even((q) => heartAt(q * 2 * PI), 50),
      { r: 1.15 },
    );
    line(
      even((q) => heartAt(q * 2 * PI).map((v) => v * 0.64) as Point, 28),
      { r: 0.85, hue: other, then: CREAMY },
    );
  },
  /** For the pavilion of the star Khue. */
  star: ({ line, ball, other }) => {
    line(starLine(1.04, 0.43, 7), { r: 1.15, then: CREAMY });
    line(starLine(0.6, 0.25, 4), { r: 0.85, hue: other, then: other });
    ball(22, 0.2, { hue: CREAMY, then: SILVER, tail: 0.08, strobe: true, life: 2.4 });
  },
  /** For the pagoda that opens like a lotus. */
  lotus: ({ line, ball }) => {
    for (const k of [-1, 1]) {
      line(petalLine(k * 1.62, 0.88, 0.15, 19), { r: 0.95, hue: RUBY, then: RUBY });
      line(petalLine(k * 1.08, 1, 0.17, 21), { r: 1, hue: RUBY, then: ROSY });
      line(petalLine(k * 0.54, 1.08, 0.18, 23), { r: 1.05, hue: ROSY, then: ROSY });
    }
    line(petalLine(0, 1.14, 0.2, 25), { r: 1.1, hue: ROSY, then: CREAMY });
    ball(26, 0.2, { hue: GOLDEN, then: AMBER, tail: 0.16, dust: 16, burn: 0.6, life: 2 });
  },
  /** Every arm breaks into four. */
  cross: ({ ball, size }) =>
    ball(17, 0.76, () => ({
      r: 1.35,
      tail: 0.3,
      dust: 26,
      burn: 0.5,
      life: 1.6,
      loose: size * 0.05,
      split: rand(0.5, 0.72),
      parts: 4,
      reach: size * 0.42,
      turn: PI / 4,
    })),
  /** Its stars end in small cracks of white. */
  crackle: ({ ball }) =>
    ball(70, 1, () => ({ tail: 0.32, dust: 10, burn: 0.6, glow: AMBER, then: AMBER, life: rand(1.3, 2.1), crackle: true })),
  /** Dim stars that begin to flash, here and there. */
  strobe: ({ ball, size }) =>
    ball(78, 0.96, () => ({
      hue: AMBER,
      then: SILVER,
      glow: AMBER,
      tail: 0.16,
      r: 1.1,
      life: rand(2.6, 3.8),
      fall: size * 0.2,
      strobe: true,
    })),
  /** Lights that sink like leaves and sway on their way. */
  leaves: ({ ball, size }) =>
    ball(26, 0.72, () => ({
      tail: 0.12,
      dust: 7,
      burn: 0.7,
      r: 1.45,
      life: rand(3.6, 5),
      fall: size * 0.3,
      sway: size * 0.09,
      then: EMBER,
    })),
} satisfies Record<string, Shell>;
export type Kind = keyof typeof SHELLS;

interface Burst {
  x: number;
  y: number;
  size: number;
  kind: Kind;
  tint: number;
  power?: number;
  bright?: number;
}
interface Rocket extends Burst {
  x0: number;
  y0: number;
  t: number;
  long: number;
  seed: number;
  open: boolean;
}
/** The light of a burst on what is around it. */
export interface Glow {
  x: number;
  y: number;
  size: number;
  r: number;
  t: number;
  tint: number;
  power: number;
  light: number;
}
interface Puff {
  x: number;
  y: number;
  u: number;
  v: number;
  r: number;
  t: number;
  life: number;
  turn: number;
  spin: number;
  which: number;
}
/** Comets that rise together: how many, how wide they open, where they lean, and whether the last one starts first. */
interface Fan {
  n?: number;
  open?: number;
  lean?: number;
  tint?: number;
  beat?: number;
  back?: boolean;
}
/** When, what, where (see `Setting.spot`), how large and in which colour. */
export type Shot = [second: number, kind: Kind | "fan", x: number, rise: number, size: number, tint: number, more?: Fan];
/** The programme of a place, again and again, and what stands in its sky without motion. */
export interface Show {
  long: number;
  list: Shot[];
  still: [x: number, rise: number, size: number, kind: Kind, tint: number][];
}

/** How they shoot somewhere. Lengths are in CSS pixels of the canvas. */
export interface Setting {
  /** Where the next one opens, and how large, when there is no programme. */
  place?: () => [x: number, y: number, size: number];
  /** Where a place of the programme is: `x` from 0 to 220, `rise` 0 at the roofs and 1 below the words. */
  spot: (x: number, rise: number, size: number, kind: Kind | "fan") => [x: number, y: number, size: number];
  /** The ground that rockets rise from. */
  from: (w: number, h: number, x: number) => number;
  /** Over other parts of the town they shoot too, `farSize` as large. */
  horizon?: () => Point;
  farSize: number;
  /** How clear it is somewhere: less behind words. */
  dim: (x: number, y: number) => number;
  thick: number;
  rich: number;
  kinds: Kind[];
  /** How many times as large as the canvas the page shows it. */
  scale: number;
}
const USUAL: Setting = {
  spot: (x, rise, size) => [x, rise, size],
  from: (w, h) => h,
  farSize: 1,
  dim: () => 1,
  thick: 1,
  rich: 1,
  kinds: ["ball", "peony", "willow", "cross", "saturn"],
  scale: 1,
};

/** How bright the world around a burst is: a flash, and a light that stays a little. */
const shine = (g: Glow) => min(1, g.t * 22) * g.power * (0.74 * exp(-5.5 * g.t) + 0.26 * exp(-1.35 * g.t));

let X = 0;
let Y = 0;
/** Where a star is `t` seconds after its shell opened: it was thrown, the air holds it back, it falls, the wind takes it along. The answer is in X and Y. */
const whereIs = (s: Star, t: number) => {
  const out = 1 - exp(-s.drag * t);
  const on = t - out / s.drag;
  X = s.x + s.u * out + s.wind * on;
  Y = s.y + s.v * out + s.fall * on;
  if (s.sway) X += s.sway * sin(s.seed * 40 + t * 2.2) * min(1, t);
};
const whereRises = (r: Rocket, t: number) => {
  const q = min(1, max(0, t / r.long));
  const p = 1 - (1 - q) ** 1.95;
  X = r.x0 + (r.x - r.x0) * p + r.size * 0.022 * sin(t * 17 + r.seed * 9) * (1 - q);
  Y = r.y0 + (r.y - r.y0) * p;
};

/** A device that cannot follow gets fewer stars in each shell. */
export const effort = { rich: 1 };

export class Fireworks {
  readonly pen: CanvasRenderingContext2D;
  readonly setting: Setting;
  w = 0;
  h = 0;
  /** Pixels of the canvas for each of its CSS pixels. */
  k = 0;
  sparks: Star[] = [];
  glows: Glow[] = [];
  private rockets: Rocket[] = [];
  private smoke: Puff[] = [];
  private show?: Show;
  /** The second of the programme. */
  clock = 0;
  private next = 0;
  private wait = rand(0.2, 0.9);
  private away = 1;
  private since = 9;
  private drawn = false;
  /** More lights on the same canvas. */
  more?: (dt: number, t: number) => void;

  /** `quiet`: it only shows what it is told to. */
  constructor(
    readonly canvas: HTMLCanvasElement,
    setting: Partial<Setting>,
    private quiet = false,
  ) {
    this.pen = canvas.getContext("2d")!;
    this.setting = { ...USUAL, ...setting };
  }
  /** Starts the programme of a place: what is fired when, again and again. */
  play(show: Show) {
    this.show = show;
    this.clock = still ? 2.4 : -0.55;
    this.next = 0;
  }
  launch(x: number, y: number, size: number, kind: Kind = any(this.setting.kinds), tint = any([0, 0, 1, 2, 3, 7])) {
    this.rockets.push({
      x0: x + rand(-0.4, 0.4) * size,
      y0: this.setting.from(this.w, this.h, x),
      x,
      y,
      size,
      kind,
      tint,
      t: 0,
      long: rand(0.85, 1.1),
      seed: random(),
      open: false,
    });
  }
  /** Comets that rise from the ground one after another and open like a fan. */
  fan(x: number, y: number, high: number, { n = 7, open = 0.9, lean = 0, tint = 0, beat = 0.07, back = false }: Fan = {}) {
    for (let i = 0; i < n; i++) {
      const a = lean + (n > 1 ? i / (n - 1) - 0.5 : 0) * open + rand(-0.02, 0.02);
      const v = 1.95 * high * rand(0.93, 1.05);
      this.sparks.push({
        ...PLAIN,
        x,
        y,
        u: v * sin(a),
        v: -v * cos(a),
        drag: 1,
        fall: high * 0.95,
        wind: high * 0.03,
        t: -beat * (back ? n - 1 - i : i),
        life: 1.7,
        tail: 0.3,
        dust: 34,
        burn: 0.8,
        loose: high * 0.035,
        drop: high * 0.12,
        glow: tint === GOLDEN ? AMBER : tint,
        hue: tint,
        then: tint,
        r: 1.7,
        seed: random(),
        bright: 1,
        turn: 1,
        split: rand(1.1, 1.3),
        parts: 14,
        reach: high * 0.12,
        round: true,
      });
    }
  }
  burst({ x, y, size, kind, tint, power = 1, bright = 1 }: Burst) {
    const many = this.setting.rich * effort.rich * min(2.1, max(0.42, (size / 46) ** 0.8));
    const spin = rand(0, 6.3);
    const other = tint === GOLDEN ? any([ROSY, RUBY, SILVER]) : tint === CREAMY ? any([ROSY, VIOLET]) : any([GOLDEN, CREAMY]);
    const u0 = size * 0.05 * bell();
    const v0 = -size * 0.05;
    const add = (u: number, v: number, { z = rand(-1, 1), ...o }: Look) => {
      this.sparks.push({
        ...PLAIN,
        x,
        y,
        u: u * size + u0,
        v: v * size + v0,
        drag: 2.7,
        fall: size * 0.17,
        wind: size * 0.09,
        t: 0,
        life: rand(1.6, 2.3),
        tail: 0.4,
        hue: tint,
        then: tint,
        glow: tint,
        turn: rand(0.4, 0.62),
        loose: size * 0.025,
        drop: size * 0.16,
        ...o,
        r: (o.r ?? 1) * (0.92 + 0.2 * z),
        bright: bright * (0.82 + 0.18 * z),
        seed: random(),
      });
    };
    const ball = (count: number, reach: number, o: Look | (() => Look)) => {
      const n = round(count * many);
      for (let i = 0; i < n; i++) {
        const z = 1 - (2 * (i + random())) / n;
        const r = sqrt(1 - z * z) * reach * (1 + 0.1 * bell());
        const a = i * 2.39996 + spin + rand(-0.35, 0.35);
        add(r * cos(a), r * sin(a), { z, ...(typeof o === "function" ? o() : o) });
      }
    };
    const yaw = cos(rand(-0.45, 0.45));
    const roll = rand(-0.09, 0.09);
    const line = (points: Point[], o: Look) =>
      points.forEach(([u, v]) => {
        const j = 1 + 0.045 * bell();
        add((u * yaw + v * roll) * j, (v - u * roll) * j, {
          drag: 3.4,
          fall: size * 0.09,
          life: rand(1.9, 2.9),
          tail: 0.13,
          dust: 5,
          burn: 0.4,
          ...o,
        });
      });
    SHELLS[kind]({ add, ball, line, spin, tint, other, size });
    // No more than three flashes in a second
    if (power === 1) {
      if (this.since < 0.34) power = 0.3;
      else this.since = 0;
    }
    this.glows.push({ x, y, size, r: size * 2.7, t: 0, tint, power, light: 0 });
    if (bright < 0.8) return;
    for (let i = 0; i < 6; i++) {
      const a = rand(0, 6.3);
      const far = size * (i ? rand(0.2, 0.72) : 0);
      this.smoke.push({
        x: x + far * cos(a),
        y: y + far * sin(a),
        u: size * rand(0.05, 0.11),
        v: size * rand(-0.02, 0.05),
        r: size * rand(0.4, 0.68),
        t: -0.08 * i,
        life: rand(4.5, 7),
        turn: rand(0, 6.3),
        spin: rand(-0.12, 0.12),
        which: floor(rand(0, 3)),
      });
    }
    if (this.smoke.length > 36) this.smoke.splice(0, this.smoke.length - 36);
  }
  private direct(dt: number) {
    const { setting } = this;
    const pace = mood.fireworks && !this.quiet ? 0.7 + 0.6 * mood.share : 0;
    if (!pace) return;
    // Far away, over other parts of the town, they shoot too
    if (setting.horizon && (this.away -= dt * pace) < 0) {
      const [x, y] = setting.horizon();
      this.burst({
        x,
        y,
        size: rand(8, 15) * setting.farSize,
        kind: any(["peony", "ball", "ball", "willow"]),
        tint: any([0, 0, 1, 2, 7]),
        power: 0.1,
        bright: 0.5,
      });
      this.away = rand(0.7, 2.3);
    }
    if (!this.show) {
      if (setting.place && (this.wait -= dt * pace) < 0) {
        this.launch(...setting.place());
        this.wait = 2.6 * rand(0.6, 1.4);
      }
      return;
    }
    const { long, list } = this.show;
    this.clock += dt * pace;
    while (this.next < list.length && list[this.next][0] <= this.clock) {
      const [, kind, x0, rise, size0, tint, more] = list[this.next++];
      const [x, y, size] = setting.spot(x0 + rand(-6, 6), rise + rand(-0.03, 0.03), size0 * rand(0.92, 1.1), kind);
      if (kind === "fan") this.fan(x, setting.from(this.w, this.h, x), size, { tint, ...more });
      else this.launch(x, y, size, kind, tint);
    }
    if (this.clock > long) {
      this.clock = 0;
      this.next = 0;
    }
  }
  tick(dt: number, t: number, quiet = false) {
    const { canvas, pen, setting, sparks, rockets, glows, smoke } = this;
    const [w, h] = sizeOf(canvas);
    if (!w || !h) return;
    const k = sharp(setting.scale);
    if (w !== this.w || h !== this.h || k !== this.k) {
      [this.w, this.h, this.k] = [w, h, k];
      this.drawn = false;
      canvas.width = round(w * k);
      canvas.height = round(h * k);
    }
    this.since += dt;
    if (dt && !quiet) this.direct(dt);
    if (!sparks.length && !rockets.length && !glows.length && !smoke.length && !this.more) {
      if (this.drawn) {
        pen.clearRect(0, 0, canvas.width, canvas.height);
        this.drawn = false;
      }
      return;
    }
    for (let i = glows.length - 1; i >= 0; i--) {
      // The flash of a burst, and its light in the air
      const g = glows[i];
      g.t += dt;
      if (g.t > 3) {
        glows.splice(i, 1);
        continue;
      }
      g.light = shine(g);
      const clear = setting.dim(g.x, g.y);
      film.lamp(g.tint, 0.55 * g.light, g.x, g.y, g.size * 0.9);
      film.air(g.tint, 0.05 * g.light * (0.3 + 0.7 * clear), g.x, g.y, g.r * 1.15);
      if (g.t < 0.17) {
        const q = (1 - g.t / 0.17) ** 1.6 * g.power * clear;
        film.light(HEAT, g.tint, 0.25, 13 * q, g.x, g.y, g.size * (0.15 + 1.3 * g.t));
        film.air(g.tint, 0.26 * q, g.x, g.y, g.size * (0.8 + 5 * g.t));
      }
    }
    for (let i = rockets.length - 1; i >= 0; i--) this.rise(rockets[i], i, dt, t);
    for (let i = sparks.length - 1; i >= 0; i--) this.star(sparks[i], i, dt, t);
    this.drift(dt);
    this.more?.(dt, t);
    film.paint(pen, canvas.width, canvas.height, [k, k, 0, 0], "copy");
    this.drawn = true;
  }
  private rise(r: Rocket, i: number, dt: number, t: number) {
    r.t += dt;
    const { rockets, setting } = this;
    const { thick } = setting;
    const born = min(r.t, r.long * 0.9);
    const u = max(0.5, r.size / 50);
    if (r.t >= r.long && !r.open) {
      r.open = true;
      this.burst(r);
    }
    if (r.t > r.long + 0.7) {
      rockets[i] = rockets[rockets.length - 1];
      rockets.pop();
      return;
    }
    if (r.t < 0.3) film.air(GOLDEN, 0.32 * exp(-r.t * 13), r.x0, r.y0, 34 * thick);
    if (!r.open) {
      // It climbs, burns out, and hangs in the dark for a moment before it opens
      const q = r.t / r.long;
      const a = q < 0.8 ? 1 : max(0, 1 - (q - 0.8) / 0.14);
      whereRises(r, r.t);
      const see = a * setting.dim(X, Y);
      let x = X;
      let y = Y;
      film.light(HEAT, GOLDEN, 0.35, see * (5 + 2 * cast(floor(t * 30))), x, y, 1.9 * thick * min(1.2, u));
      for (let n = 1; n < 5; n++) {
        whereRises(r, r.t - n * 0.045);
        film.trail(
          CREAMY,
          AMBER,
          (n - 1) / 4,
          n / 4,
          x,
          y,
          X,
          Y,
          (1.5 - 0.24 * (n - 1)) * thick,
          (1.5 - 0.24 * n) * thick,
          see * 1.9 * (1 - (n - 1) / 4) ** 1.4,
          see * 1.9 * (1 - n / 4) ** 1.4,
        );
        x = X;
        y = Y;
      }
    }
    for (let j = max(0, ceil((r.t - 0.65) * 60) - 1); j < born * 60; j++) {
      // Sparks that fall off on the way
      const c = cast(j * 3.7 + r.seed * 97);
      const age = r.t - (j + cast(j * 5.9 + r.seed * 13)) / 60;
      const long = 0.12 + 0.5 * c * c;
      const p = age / long;
      if (age < 0 || p >= 1) continue;
      whereRises(r, r.t - age);
      const s = (cast(j * 9.3 + r.seed * 31) - 0.5) * 22 * u * age;
      const young = p < 0.45;
      film.light(
        young ? CREAMY : GOLDEN,
        young ? GOLDEN : EMBER,
        young ? p / 0.45 : (p - 0.45) / 0.55,
        2.4 * (0.35 + 0.65 * c) * (1 - p) * setting.dim(X, Y) * (0.3 + 0.7 * cast(floor(t * 20) + j)),
        X + s,
        Y + 34 * u * age * age + 5 * u * age,
        (0.5 + 0.4 * c) * thick,
      );
    }
  }
  private star(s: Star, i: number, dt: number, t: number) {
    s.t += dt;
    if (s.t < 0) return;
    const { sparks, setting } = this;
    const { thick } = setting;
    if (s.split && !s.ends && s.t >= s.split) {
      whereIs(s, s.split);
      const x = X;
      const y = Y;
      s.life = s.split;
      s.ends = true;
      if (s.round) this.glows.push({ x, y, size: s.reach, r: s.reach * 2.6, t: 0, tint: s.hue, power: 0.16, light: 0 });
      for (let n = 0; n < s.parts; n++) {
        const a = s.round ? rand(0, 6.3) : s.turn + rand(-0.14, 0.14) + (n * 2 * PI) / s.parts;
        const far = s.reach * (s.round ? sqrt(random()) : rand(0.85, 1.1));
        sparks.push({
          ...PLAIN,
          x,
          y,
          u: far * cos(a),
          v: far * sin(a),
          drag: 3.2,
          fall: s.reach * 0.5,
          wind: s.wind,
          t: 0.07,
          life: rand(0.8, 1.3),
          tail: 0.16,
          dust: s.round ? 0 : 14,
          burn: 0.4,
          loose: 1,
          drop: s.reach * 0.3,
          hue: s.hue,
          then: CREAMY,
          glow: s.glow,
          turn: 0.5,
          r: s.r * 0.7,
          seed: random(),
          bright: s.bright,
        });
      }
    }
    const q = s.t / s.life;
    if (s.t > s.life + (s.dust ? s.burn : 0) + (s.crackle ? 0.7 : 0)) {
      sparks[i] = sparks[sparks.length - 1];
      sparks.pop();
      return;
    }
    whereIs(s, min(s.t, s.life));
    const x = X;
    const y = Y;
    const see = setting.dim(x, y) * s.bright;
    if (q < 1) {
      let a = q < 0.55 ? 1 : ((1 - q) / 0.45) ** 1.3;
      if (q > 0.45) a *= 0.5 + 0.5 * cast(floor(t * 21) + s.seed * 977);
      const flash = s.strobe && q > 0.28;
      if (flash) a = cast(floor(t * 11 + s.seed * 7) + s.seed * 613) > 0.74 ? 1.6 * min(1, (1 - q) * 6) : 0.05;
      // White with heat at first, then its colour, and at the end another one
      const hot = exp(-s.t * 9);
      const young = hot > 0.12;
      const t0 = flash ? SILVER : young ? HEAT : s.hue;
      const t1 = flash ? SILVER : young ? s.hue : s.then;
      const m = young ? 1 - hot : min(1, max(0, (q - s.turn + 0.09) / 0.18));
      a *= see * min(1, 0.25 + s.t * 7);
      film.light(t0, t1, m, (5 + 9 * hot + (flash ? 5 : 0)) * a, x, y, s.r * thick * (1.75 + 0.6 * hot + (flash ? 0.5 : 0)));
      let px = x;
      let py = y;
      let was = 0;
      const n = s.tail > 0.25 ? 4 : 2;
      const glow = (f: number) => 2.1 * (1 + 2 * hot) * a * (1 - f) ** 1.45;
      const wide = (f: number) => s.r * thick * (1.15 - 0.75 * f);
      for (let j = 1; j <= n; j++) {
        const f = (j / n) ** 1.35;
        const past = s.t - s.tail * f;
        whereIs(s, max(0, past));
        film.trail(
          young ? HEAT : m > 0.5 ? s.then : s.hue,
          s.glow,
          young ? max(was, 1 - hot * 1.3) : was,
          max(f, young ? 1 - hot * 1.3 : 0),
          px,
          py,
          X,
          Y,
          wide(was),
          wide(f),
          glow(was),
          glow(f),
        );
        px = X;
        py = Y;
        was = f;
        if (past <= 0) break;
      }
    }
    if (s.dust) {
      // The grains it lost on its way: where each came off is worked out once
      const bits = (s.bits ??= []);
      const end = min(s.t, s.life * 0.94) * s.dust;
      const now = floor(t * 17);
      const odd = s.seed * 71;
      while (bits.length < 4 * end) {
        const j = bits.length / 4;
        const born = (j + 0.9 * cast(j * 3.1 + s.seed * 51)) / s.dust;
        whereIs(s, born);
        bits.push(X, Y, born, s.burn * (0.3 + 0.7 * cast(j * 7.7 + s.seed * 333)));
      }
      for (let j = max(0, ceil((s.t - s.burn) * s.dust) - 1), n = bits.length / 4; j < n; j++) {
        const i = 4 * j;
        const age = s.t - bits[i + 2];
        const p = age / bits[i + 3];
        if (age < 0 || p >= 1) continue;
        const a = 2.7 * (1 - p) * see * (0.25 + 0.75 * cast(now + j * 3 + odd));
        if (a < 0.03) continue;
        const wide = s.loose * (1 + 5 * age);
        const young = p < 0.35;
        film.light(
          young ? s.hue : s.glow,
          young ? s.glow : EMBER,
          young ? p / 0.35 : (p - 0.35) / 0.65,
          a,
          bits[i] + (cast(j * 5.3 + s.seed * 91) - 0.5) * wide + s.wind * age,
          bits[i + 1] + (cast(j * 9.1 + s.seed * 17) - 0.5) * wide + s.drop * age * age,
          0.82 * thick,
        );
      }
    }
    if (s.crackle && q > 0.55)
      for (let j = 0; j < 5; j++) {
        const at = s.life * (0.6 + 0.4 * cast(j * 2.3 + s.seed * 41)) + 0.55 * cast(j * 4.9 + s.seed * 83);
        const age = s.t - at;
        if (age < 0 || age > 0.075) continue;
        whereIs(s, min(at, s.life));
        film.light(
          HEAT,
          HEAT,
          0,
          13 * see * (1 - age / 0.075),
          X + (cast(j * 6.1 + s.seed * 19) - 0.5) * 15 * thick,
          Y + (cast(j * 8.3 + s.seed * 67) - 0.5) * 15 * thick,
          1.7 * thick,
        );
      }
  }
  /** The smoke that hangs where shells opened. */
  private drift(dt: number) {
    const { smoke, setting } = this;
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i];
      s.t += dt;
      if (s.t < 0) continue;
      const q = s.t / s.life;
      if (q >= 1) {
        smoke.splice(i, 1);
        continue;
      }
      const x = s.x + s.u * s.t;
      const y = s.y + s.v * s.t;
      film.puff(
        s.which,
        0.66 * min(1, s.t * 1.8) * (1 - q) ** 1.2 * (0.35 + 0.65 * setting.dim(x, y)),
        x,
        y,
        s.r * (0.55 + 0.75 * (1 - exp(-1.1 * s.t)) + 0.09 * s.t),
        s.turn + s.spin * s.t,
      );
    }
  }
  /** Without motion: a few that stand in the sky. */
  pose(list: [x: number, y: number, size: number, kind: Kind, tint: number][]) {
    for (const all of [this.sparks, this.glows, this.smoke, this.rockets]) all.length = 0;
    this.tick(0, 0, true);
    for (const [x, y, size, kind, tint] of list) {
      this.since = 9;
      this.burst({ x, y, size, kind, tint });
    }
    for (let n = 0; n < 16; n++) this.tick(0.05, 0, true);
  }
}
