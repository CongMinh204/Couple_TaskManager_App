import { CREAM, FLAME, GOLD, HOT, INKY, LIT, NIGHT, RED, WARM } from "./drawing";
import { AMBER, CREAMY, EMBER, film, GOLDEN, HAZE, HEAT, RUBY } from "./light";
import { CLOCK, lakeHouses, LOTUS } from "./places";
import { SHORE } from "./scenery";
import { BRIDGE, FACES } from "./sights";
import { effort } from "./fireworks";
import { abs, ceil, cos, dice, floor, max, min, mix, PI, round, sin, tone, type Point } from "./tools";

// What moves in the five places, painted on a canvas over them; and the fireworks that stand on the ground.
type Pen = CanvasRenderingContext2D;

const line = (pen: Pen, css: string, width: number, ...points: Point[]) => {
  pen.strokeStyle = tone(css);
  pen.lineWidth = width;
  pen.lineCap = "round";
  pen.beginPath();
  points.forEach((p) => pen.lineTo(...p));
  pen.stroke();
};
const spot = (pen: Pen, css: string, x: number, y: number, r: number, a = 1) => {
  pen.globalAlpha = a;
  pen.fillStyle = tone(css);
  pen.beginPath();
  pen.arc(x, y, r, 0, 6.3);
  pen.fill();
  pen.globalAlpha = 1;
};
/** A soft light around a lamp. */
const halo = (pen: Pen, tint: number, x: number, y: number, r: number, a: number) => {
  pen.globalAlpha = a;
  pen.drawImage(HAZE[tint], x - r, y - r, 2 * r, 2 * r);
  pen.globalAlpha = 1;
};

const petals = LOTUS.map(([d, color]) => [new Path2D(d), color] as const);
const flame = new Path2D("M-1.2 0C-2-2-.6-3.3 0-5 .6-3.3 2-2 1.2 0z");
/** A lantern in the shape of a lotus that drifts on the water; and where the `n`th is now. */
type Lantern = [x: number, y: number, speed: number, size: number];
const afloat = ([x0, y0, v]: Lantern, n: number, t: number): Point => [
  ((((x0 + v * t) % 250) + 250) % 250) - 15,
  y0 + 0.7 * sin(t * 1.3 + n * 2),
];
function floats(pen: Pen, t: number, list: Lantern[]) {
  list.forEach((one, n) => {
    const [x, y] = afloat(one, n, t);
    const s = one[3];
    pen.save();
    pen.translate(x, y);
    pen.scale(s, s);
    halo(pen, GOLDEN, 0, -4, 19, 0.42 + 0.08 * sin(t * 7 + n));
    for (let i = 0; i < 5; i++) {
      pen.globalAlpha = 0.4 * (1 - i / 5);
      line(
        pen,
        i % 2 ? GOLD : HOT,
        1.1,
        [-3.4 + i * 0.4 + sin(t * 2.4 + i + n) * 1.2, 2.2 + i * 2],
        [3.4 - i * 0.4 + sin(t * 2.4 + i + n) * 1.2, 2.2 + i * 2],
      );
    }
    pen.globalAlpha = 1;
    pen.rotate(0.05 * sin(t * 1.1 + n * 3));
    petals.forEach(([d, css], i) => {
      pen.fillStyle = tone(css);
      pen.fill(d);
      if (i < 2) {
        pen.save();
        pen.scale(-1, 1);
        pen.fill(d);
        pen.restore();
      }
    });
    pen.translate(0, -5.4);
    pen.scale(1, 1 + 0.16 * sin(t * 11 + n * 5));
    pen.fillStyle = tone(FLAME);
    pen.fill(flame);
    pen.restore();
  });
}
/** The old turtle of the lake looks who is there, and dives again. */
const SHELL = new Path2D("M-9 1.5C-8.5-3.8-4-6.5 1-6.5S9.5-3.5 10 1.5z");
function oldTurtle(pen: Pen, t: number) {
  const s = (t + 11) % 19;
  if (s > 10) return;
  const out = min(1, s / 1.4, (10 - s) / 1.4);
  const x = 118 + s * 5.6;
  const y = 321;
  pen.lineWidth = 0.8;
  for (let i = 0; i < 3; i++) {
    const q = (s * 0.42 + i / 3) % 1;
    pen.globalAlpha = 0.5 * (1 - q) * out;
    pen.strokeStyle = tone(CREAM);
    pen.beginPath();
    pen.ellipse(x + 2 - q * 6, y + 1, 9 + 15 * q, 2 + 3.4 * q, 0, 0, 6.3);
    pen.stroke();
  }
  pen.globalAlpha = 1;
  pen.save();
  pen.beginPath();
  pen.rect(x - 24, y - 18, 54, 19);
  pen.clip();
  pen.translate(x, y + (1 - out) * 11 + 0.5 * sin(t * 2));
  pen.fillStyle = tone(mix(GOLD, 44, NIGHT));
  pen.fill(SHELL);
  pen.lineWidth = 0.8;
  pen.strokeStyle = tone(LIT);
  pen.stroke(SHELL);
  line(pen, LIT, 0.6, [-4, 1], [-3, -5.4]);
  line(pen, LIT, 0.6, [1.2, 1], [1, -6.2]);
  line(pen, LIT, 0.6, [6, 1], [5, -5.2]);
  line(pen, LIT, 0.6, [-7.6, -2], [9, -2]);
  const look = 1.4 * sin(s * 1.1);
  line(pen, mix(GOLD, 62, NIGHT), 3.2, [9, 0], [13.5, -4 - look]);
  pen.fillStyle = tone(mix(GOLD, 62, NIGHT));
  pen.beginPath();
  pen.ellipse(15.2, -5 - look, 3.1, 2.3, 0.1, 0, 6.3);
  pen.fill();
  spot(pen, INKY, 16, -5.7 - look, 0.6);
  pen.restore();
}
/** A flag in the wind; `x y` the top of its pole. */
function flag(pen: Pen, x: number, y: number, w: number, h: number, t: number) {
  const wave = (q: number) => 1.5 * q * sin(t * 5 - q * 5);
  pen.beginPath();
  for (let i = 0; i <= 8; i++) pen[i ? "lineTo" : "moveTo"](x - (w * i) / 8, y + wave(i / 8));
  for (let i = 8; i >= 0; i--) pen.lineTo(x - (w * i) / 8, y + h + wave(i / 8));
  pen.fillStyle = tone(RED);
  pen.fill();
  const cx = x - w / 2;
  const cy = y + h / 2 + wave(0.5);
  pen.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = (i % 2 ? 0.13 : 0.32) * h;
    const a = (i * PI) / 5;
    pen[i ? "lineTo" : "moveTo"](cx + r * sin(a), cy - r * cos(a));
  }
  pen.fillStyle = tone(GOLD);
  pen.fill();
}
/** The night train over the river. `near` paints the side of the bridge that is before it. */
function traffic(pen: Pen, t: number, near: () => void) {
  const { at, deck } = BRIDGE;
  const quad = (list: [s: number, y: number, off: number][], css: string, a = 1) => {
    pen.globalAlpha = a;
    pen.fillStyle = tone(css);
    pen.beginPath();
    list.forEach((p, i) => {
      const [x, y] = at(...p);
      pen[i ? "lineTo" : "moveTo"](x, y);
    });
    pen.fill();
    pen.globalAlpha = 1;
  };
  const run = 34;
  const k = floor(t / run);
  const s = t % run;
  const away = k % 2 === 1;
  const nose = away ? -60 + s * 46 : 900 - s * 46;
  const cars = Array.from({ length: 7 }, (_, i) => (away ? nose - 20 * (i + 1) + 0.6 : nose + 20 * i + 0.4))
    .filter((a) => a > -72 && a < 860)
    .sort((a, b) => b - a);
  for (const a of cars) {
    const b = a + 19;
    const y = deck + 0.9;
    const wall = (y0: number, y1: number, css: string, o = 1, u = a, v = b) =>
      quad(
        [
          [max(u, -70), y0, 1.5],
          [max(u, -70), y1, 1.5],
          [max(v, -70), y1, 1.5],
          [max(v, -70), y0, 1.5],
        ],
        css,
        o,
      );
    quad(
      [
        [max(a, -70), y, 1.5],
        [max(a, -70), y + 3.9, 1.5],
        [max(a, -70), y + 3.9, -1.5],
        [max(a, -70), y, -1.5],
      ],
      mix(NIGHT, 60, RED),
    );
    wall(y, y + 3.9, mix(RED, 78, NIGHT));
    wall(y + 1.1, y + 1.55, CREAM);
    wall(y + 3.5, y + 3.9, mix(NIGHT, 60, CREAM));
    if (at(a, 0)[2] > 1.15) for (let i = 0; i < 7; i++) wall(y + 1.95, y + 3.2, FLAME, 1, a + 1.6 + i * 2.4, a + 3.2 + i * 2.4);
    else wall(y + 2, y + 3.1, FLAME, 0.9, a + 1, b - 1);
  }
  if (cars.length && (away ? nose < 860 : nose > -54)) {
    const [x, y, z] = at(nose, deck + 2.6, 0);
    halo(pen, away ? RUBY : CREAMY, x, y, 5 + z * 4, 0.75);
    spot(pen, away ? RED : "white", x, y, 0.5 + z * 0.24);
  }
  if (cars.length) near();
}
const HULL = new Path2D("M-15-1.5C-10 2.8 10 2.8 15-2.2L11 4.2H-10.5z");
const HOOD = new Path2D("M-6.5 1.5C-6.5-5.5 4.5-5.5 4.5 1.5z");
/** A boat that lies on the river with its lamp lit. */
function boat(pen: Pen, t: number) {
  pen.save();
  pen.translate(119, 311 + 0.7 * sin(t * 1.4));
  pen.rotate(0.03 * sin(t * 1.2));
  halo(pen, GOLDEN, 7.5, -7, 17, 0.45);
  for (let i = 0; i < 4; i++) {
    pen.globalAlpha = 0.34 * (1 - i / 4);
    line(pen, GOLD, 1.1, [4 + sin(t * 2.2 + i) * 1.6, 6.5 + i * 2.4], [11 + sin(t * 2.2 + i) * 1.6, 6.5 + i * 2.4]);
  }
  pen.globalAlpha = 1;
  pen.fillStyle = tone(mix(GOLD, 40, NIGHT));
  pen.fill(HOOD);
  line(pen, WARM, 0.7, [-3, -3], [-3, 2]);
  line(pen, WARM, 0.7, [1.4, -3.2], [1.4, 2]);
  pen.fillStyle = tone(mix(GOLD, 22, INKY));
  pen.fill(HULL);
  line(pen, WARM, 0.8, [-14, -0.8], [-6, 1.3], [6, 1.2], [14, -1.4]);
  line(pen, WARM, 0.7, [7.5, 0], [7.5, -8]);
  spot(pen, FLAME, 7.5, -6.4, 1.5);
  pen.restore();
}

// Fireworks that stand on the ground. They follow from the time alone, so they need no memory.
/** How far something is on that runs from `from` to `to` in the programme. */
const during = (s: number, from: number, to: number, soft = 0.7) => max(0, min(1, (s - from) / soft, (to - s) / soft));
/** Smoke over a fire on the ground. */
const fumes = (t: number, x: number, y: number, high: number, a: number, seed: number) => {
  for (let i = 0; i < 3; i++) {
    const q = (t / 3.1 + i / 3 + seed * 0.37) % 1;
    film.puff(
      (i + seed) % 3,
      a * min(1, q * 5) * (1 - q) ** 1.3,
      x + high * 0.3 * q * q,
      y - high * (0.25 + 0.95 * q),
      high * (0.3 + 0.75 * q),
      seed + 0.6 * q,
    );
  }
};
/** The looks of a fine spark in the course of its life: from when, its colour and the next one, how bright. */
const AGES = [
  [0, HEAT, CREAMY, 3.2],
  [0.16, CREAMY, GOLDEN, 2.8],
  [0.42, GOLDEN, AMBER, 1.9],
  [0.7, AMBER, EMBER, 1],
  [1, EMBER, EMBER, 0],
];
let T0 = 0;
let T1 = 0;
let MIX = 0;
let BRIGHT = 0;
const aged = (p: number, tint: number) => {
  let i = 0;
  while (i < 3 && p >= AGES[i + 1][0]) i++;
  const [from, a, b, high] = AGES[i];
  const [to, , , low] = AGES[i + 1];
  MIX = min(1, (p - from) / (to - from));
  T0 = a === GOLDEN ? tint : a;
  T1 = b === GOLDEN ? tint : b;
  BRIGHT = high + (low - high) * MIX;
};
type Jet = [x: number, y: number, high: number, lean?: number];
/** Fountains: fine sparks thrown up, that bend, fall and go out. In `glass`, the line of the water, they are seen once more. */
function jets(t: number, list: Jet[], power: number, { tint = GOLDEN, glass = 0 }: { tint?: number; glass?: number } = {}) {
  if (power < 0.03) return;
  const tick = floor(t * 24);
  const step = ceil(list.length / 6);
  const on = min(1, power * 1.4);
  const low = (y: number) => glass + 0.55 * (glass - y);
  list.forEach(([x, y, high, lean = 0], j) => {
    const h = high * power * (0.95 + 0.05 * sin(t * 9 + j * 2));
    const g = h * 4.2;
    const n = round((30 + high * 1.15) * effort.rich);
    if (j % step === 0) film.lamp(tint, 0.5 * on, x, y - high * 0.35, high * 0.9);
    fumes(t, x, y, high, 0.3 * power, j);
    film.air(tint, 0.09 * on, x, y - high * 0.3, high * 1.1);
    film.light(HEAT, tint, 0.3, 5 * on * (0.9 + 0.1 * sin(t * 31 + j)), x, y - 1, 2.4);
    for (let i = 0; i < n; i++) {
      const life = 0.6 + 0.62 * dice(i + j * 40);
      const turn = t / life + dice(i * 3 + j * 17);
      const k = floor(turn) % 997;
      const s = (turn - floor(turn)) * life;
      const a = lean + (dice(i + k * 1.3 + j * 7) - 0.5) * (0.24 + 0.62 * dice(i * 9 + k));
      const v = h * (1.75 + 1.25 * dice(i * 5 + k * 0.7));
      const past = max(0, s - 0.055);
      const u = sin(a) * v;
      const w = cos(a) * v;
      const x0 = x + u * past;
      const y0 = y - w * past + 0.5 * g * past * past;
      const x1 = x + u * s;
      const y1 = y - w * s + 0.5 * g * s * s;
      aged(s / life, tint);
      const b = BRIGHT * on;
      film.trail(T0, T1, MIX, min(1, MIX + 0.3), x1, y1, x0, y0, 0.55, 0.3, b, 0.3 * b);
      if (glass) film.trail(T0, T1, MIX, MIX, x1, low(y1), x0, low(y0), 0.7, 0.5, 0.26 * b, 0.1 * b);
      if (s > 0.3 && dice(i * 7 + tick) > 0.72)
        film.light(HEAT, tint, 0.2, 5 * on, x1 + 3 * (dice(i + tick) - 0.5), y1 + 3 * (dice(i * 2 + tick) - 0.5), 0.6);
    }
  });
}
/** A fall of gold sparks from the bridge into the river: it catches fire from near to far, `s` seconds ago. */
function fireFall(t: number, s: number, long: number) {
  if (s < 0 || s > long + 2) return;
  const { at, deck } = BRIDGE;
  const n = 104;
  const top = deck - 1.1;
  const tick = floor(t * 14);
  const along = (part: number) => -46 + 236 * part ** 1.5;
  const burns = (part: number, soft: number) => max(0, min(1, (s - part * 1.5) / soft, (long + part * 0.6 - s) / soft));
  for (let i = 0; i <= 15; i++) {
    // Its light in the smoke over the water
    const part = i / 15;
    const on = burns(part, 0.8);
    if (!on) continue;
    const [x, y, z] = at(along(part), top * 0.45, 5.7);
    const r = 5.4 * z + 5;
    film.air(GOLDEN, 0.06 * on, x, y, r * 1.7);
    if (i % 3 === 0) {
      film.lamp(GOLDEN, 0.55 * on, x, y, r * 1.3);
      fumes(t + i, x, at(along(part), 0, 5.7)[1] + 4, r * 1.5, 0.4 * on, i);
    }
  }
  for (let i = 0; i < n; i++) {
    const part = i / n;
    const on = burns(part, 0.5);
    if (!on) continue;
    const p = along(part);
    for (let j = 0; j < 7; j++) {
      const life = 1 + 0.42 * dice(i * 7 + j);
      const turn = t / life + dice(i + j * 31);
      const q = turn % 1;
      const k = floor(turn) % 997;
      const sway = (0.55 * sin(t * 1.7 + i * 0.2) + 1.5 * (dice(i * 3 + k) - 0.5)) * q;
      const fall = (v: number) => top * (1 - max(0, v) ** 1.5) * on + top * (1 - on);
      const run = 0.1 + 0.13 * dice(i + k + j);
      const [x0, y0] = at(p + sway, fall(q - run), 5.7);
      const [x1, y1, z] = at(p + sway, fall(q), 5.7);
      const r = 0.12 * z;
      aged(0.75 * q, GOLDEN);
      film.trail(T0, T1, MIX, MIX, x1, y1, x0, y0, r, 0.7 * r, BRIGHT, 0.35 * BRIGHT);
      if (q > 0.25 && dice(i * 5 + j + tick) > 0.8)
        film.light(HEAT, CREAMY, 0.3, 6, x1 + 2.4 * (dice(i + tick) - 0.5), y1, 1.2 * r);
      if (j % 2) {
        const [x2, y2] = at(p + sway, -fall(q) * on, 5.7);
        const [x3, y3] = at(p + sway, -fall(q - 0.16) * on, 5.7);
        const wave = 1.6 * sin(t * 3 + y2 * 0.5);
        film.trail(GOLDEN, AMBER, 1 - q, 1 - q, x2 + wave, y2, x3 + wave, y3, 1.5 * r, 1.5 * r, 0.32, 0.2);
      }
    }
    if (dice(i * 3 + floor(t * 9)) > 0.45) {
      const [x, y] = at(p, 0, 5.7);
      const wide = 1 + 3 * dice(i + floor(t * 9));
      film.trail(CREAMY, GOLDEN, 0.2, 0.8, x - wide, y + 1.2 * dice(i), x + wide, y + 1.2 * dice(i), 0.7, 0.5, 1.3, 0.5);
    }
  }
}
/** The hands of the post office show the time of now. */
const HANDS: [foot: number, tip: number, wide: number, color: string][] = [
  [1.5, -4.4, 1.9, CREAM],
  [2, -7.4, 1.3, CREAM],
  [2.6, -8.2, 0.7, GOLD],
];
function showTime(pen: Pen) {
  const now = new Date();
  const s = now.getSeconds();
  const m = now.getMinutes() + s / 60;
  const turns = [((now.getHours() % 12) + m / 60) / 12, m / 60, s / 60];
  for (const [x, y, high, narrow] of FACES) {
    pen.save();
    pen.translate(CLOCK[0] + x, CLOCK[1] + y);
    pen.scale(high * narrow, high);
    HANDS.forEach(([a, b, wide, css], i) => {
      pen.save();
      pen.rotate(2 * PI * turns[i]);
      line(pen, css, wide, [0, a], [0, b]);
      pen.restore();
    });
    spot(pen, GOLD, 0, 0, 1.1);
    pen.restore();
  }
}
/** Here and there someone switches a lamp off and on again. */
const HOUSES = lakeHouses();
const WINKS = [0, 1, 2].map(
  (n) => new Path2D(HOUSES.draw(HOUSES.panes.filter((p, i) => p[2] < 0.1 && p[1] < 242 && i % 3 === n))),
);
const wink = (pen: Pen, t: number) => {
  pen.fillStyle = tone(FLAME);
  WINKS.forEach((path, i) => {
    pen.globalAlpha = 0.85 * max(0, min(1, 0.5 + 1.6 * sin(t * (0.5 + 0.17 * i) + i * 2)));
    pen.fill(path);
  });
  pen.globalAlpha = 1;
};

const LANTERNS: Lantern[] = [
  [148, 319, 1, 0.98],
  [230, 311, 1.1, 0.86],
];
const FAR_LANTERNS: Lantern[] = [
  [24, 291, 1.5, 0.6],
  [112, 298, 1.2, 0.72],
  [196, 294, 1.4, 0.66],
];
/** Five tubes on the quay: where they end, how high they shoot, and how they lean. */
export const TUBES: Required<Jet>[] = [
  [132, 324, 40, -0.2],
  [149, 321, 54, -0.1],
  [166, 319.5, 66, 0],
  [183, 321, 54, 0.1],
  [200, 324, 40, 0.2],
];
export const EMBANKMENT = Array.from({ length: 10 }, (_, i): Jet => [11 + i * 22, 272.5, 24]);
interface Motion {
  /** What moves by itself; `big` in the sidebar. */
  move: (pen: Pen, t: number, big: boolean, near: () => void) => void;
  /** Lanterns that are behind the sight. */
  behind?: (pen: Pen, t: number) => void;
  /** What burns on the ground at second `s` of the programme, and how much of its light the walls get. */
  fire: (t: number, s: number, big: boolean) => void;
  heat: (s: number) => number;
}
/** In the order of `PLACES`. */
export const MOTIONS: Motion[] = [
  {
    move: (pen, t, big) => {
      if (big) {
        wink(pen, t);
        floats(pen, t, [
          [205, 311, -1.5, 0.62],
          [150, 309, -1.2, 0.58],
          [96, 313, -1.7, 0.66],
        ]);
        oldTurtle(pen, t);
      }
    },
    fire: () => {},
    heat: () => 0,
  },
  {
    move: (pen, t, big) => {
      if (big)
        floats(pen, t, [
          [30, 303, 1.6, 0.7],
          [128, 312, 1.3, 0.86],
          [214, 301, 1.8, 0.62],
          [178, 322, 1.1, 0.95],
        ]);
    },
    heat: (s) => max(during(s, 0.4, 4.8), during(s, 7, 10.8)),
    fire: (t, s, big) => {
      jets(
        t,
        [
          [104, 278, 34, -0.06],
          [190, 278, 34, 0.06],
        ],
        during(s, 0.4, 4.8),
        { glass: big ? 289 : 0 },
      );
      jets(
        t,
        [
          [82, 278, 26],
          [104, 278, 32],
          [190, 278, 32],
          [212, 278, 26],
        ],
        during(s, 7, 10.8),
        { tint: 1, glass: big ? 289 : 0 },
      );
    },
  },
  {
    move: (pen, t) => {
      showTime(pen);
      halo(pen, RUBY, 151, 113, 8, 0.45 + 0.4 * sin(t * 1.85));
      line(pen, LIT, 0.9, [209, 176], [209, 143]);
      flag(pen, 208.6, 144, 20, 12.6, t);
    },
    heat: (s) => max(0.7 * during(s, 0.2, 6), during(s, 6.8, 12.6)),
    fire: (t, s, big) => {
      jets(t, EMBANKMENT, during(s, big ? 6.8 : 1, 12.6), { glass: big ? SHORE + 1 : 0 });
      if (big) {
        TUBES.forEach((tube, i) => jets(t + i * 3, [tube], during(s, 0.2 + 0.16 * abs(i - 2), 6), { tint: i % 2 }));
      }
    },
  },
  {
    move: (pen, t, big, near) => {
      traffic(pen, t, near);
      if (big) boat(pen, t);
    },
    fire: (t, s) => fireFall(t, s - 0.2, 8.4),
    heat: (s) => during(s, 0.2, 10.6, 1.6),
  },
  {
    heat: (s) => 0.6 * max(during(s, 1, 5.4), during(s, 7, 11.6)),
    behind: (pen, t) => floats(pen, t, FAR_LANTERNS),
    move: (pen, t, big) => {
      // The lanterns under its roof
      [
        [-48.5, -92.5, 4.5],
        [-37, -88, 5],
        [-25, -87, 4],
        [25, -87, 4],
        [37, -88, 5],
        [48.5, -92.5, 4.5],
      ].forEach(([x, y, long], i) => {
        pen.save();
        pen.translate(150 + x * 0.97, 302 + y * 0.97);
        pen.rotate(0.13 * sin(t * 1.7 + i * 0.8));
        line(pen, LIT, 0.5, [0, 0], [0, long]);
        halo(pen, i % 2 ? GOLDEN : AMBER, 0, long + 2.4, 9, 0.5);
        pen.fillStyle = tone(i % 2 ? GOLD : RED);
        pen.beginPath();
        pen.ellipse(0, long + 2.4, 2.9, 2.5, 0, 0, 6.3);
        pen.fill();
        line(pen, i % 2 ? RED : GOLD, 0.7, [-1.2, long + 0.2], [1.2, long + 0.2]);
        line(pen, i % 2 ? RED : GOLD, 0.7, [-1.2, long + 4.7], [1.2, long + 4.7]);
        line(pen, GOLD, 0.7, [0, long + 5], [0.3 * sin(t * 2 + i), long + 8.4]);
        pen.restore();
      });
      if (big) floats(pen, t, LANTERNS);
    },
    fire: (t, s, big) => {
      if (!big) {
        jets(
          t,
          [
            [126, 300, 22],
            [176, 300, 22],
          ],
          max(during(s, 1, 5.4), during(s, 7, 11.6)),
        );
        return;
      }
      [...FAR_LANTERNS, ...LANTERNS].forEach((l, i) => {
        const n = i < FAR_LANTERNS.length ? i : i - FAR_LANTERNS.length;
        const [x, y] = afloat(l, n, t);
        jets(t + i * 5, [[x, y - 9 * l[3], 34 * l[3]]], max(during(s, 1 + i * 0.4, 5.4), during(s, 7 + i * 0.3, 11.6)), {
          tint: i % 2,
        });
      });
    },
  },
];
