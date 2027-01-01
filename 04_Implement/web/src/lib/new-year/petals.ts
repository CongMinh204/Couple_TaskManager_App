import { RGB } from "./light";
import { abs, ceil, cos, dice, floor, hypot, lasting, max, min, PI, rgb, round, sin, sqrt, type Rgb } from "./tools";

// The flowers, buds, leaves and petals of a peach tree are small bodies: they are lit and painted once, and after that the wind only moves their pictures.
type Spot = [x: number, y: number, z: number];
export const blend = (a: Rgb, b: Rgb, q: number): Rgb => [
  a[0] + (b[0] - a[0]) * q,
  a[1] + (b[1] - a[1]) * q,
  a[2] + (b[2] - a[2]) * q,
];
/** From 0 at `a` to 1 at `b`, softly. */
const between = (a: number, b: number, v: number) => {
  const q = min(1, max(0, (v - a) / (b - a)));
  return q * q * (3 - 2 * q);
};
const toward = (x: number, y: number, z: number): Spot => {
  const n = hypot(x, y, z);
  return [x / n, y / n, z / n];
};
/** Light comes from above on the left; that of the fireworks from below. */
const LAMP = toward(-0.5, -0.6, 0.62);
const GLINT = toward(-0.5, -0.6, 1.62);
const BELOW = toward(-0.45, 0.5, 0.74);
/** All are mixes of the colours of the palette; the green of young leaves lies between gold and night, the long way around the wheel. */
export const PEACH = {
  deep: rgb("color-mix(in srgb, var(--accent) 94%, black)"),
  mid: rgb("color-mix(in srgb, var(--accent) 58%, white)"),
  rim: rgb("color-mix(in srgb, var(--accent) 20%, white)"),
  silk: rgb("color-mix(in srgb, var(--accent) 12%, white)"),
  pollen: rgb("var(--accent-2)"),
  cup: rgb("color-mix(in srgb, color-mix(in srgb, var(--accent) 70%, var(--accent-2)) 50%, black)"),
  leaf: rgb("color-mix(in oklch longer hue, var(--accent-2) 72%, var(--sky))"),
  bark: rgb("color-mix(in srgb, color-mix(in srgb, var(--accent-2) 60%, var(--accent)) 42%, black)"),
  /** In the light of the night. */
  night: rgb("color-mix(in srgb, var(--sky) 30%, white)"),
};
const WHITE: Rgb = [255, 255, 255];
export const ink = (c: number[], a = 1) => `rgba(${c.map((v) => round(max(0, min(255, v)))).join()},${a})`;
/** Darker or lighter. */
export const times = (c: Rgb, by: number): Rgb => [c[0] * by, c[1] * by, c[2] * by];

/** A picture is painted large, `UNIT` pixels for the length of a petal, and reaches `REACH` units to each side. */
const UNIT = 42;
const REACH = 1.2;
/** The same picture in steps of half its size: small ones are taken from a small one, so that nothing flickers. */
const halved = (c: HTMLCanvasElement) => {
  const all = [c];
  while (all[all.length - 1].width > 26) {
    const from = all[all.length - 1];
    const side = ceil(from.width / 2);
    const pen = lasting(side);
    pen.imageSmoothingQuality = "high";
    pen.drawImage(from, 0, 0, side, side);
    all.push(pen.canvas);
  }
  return all;
};
const washed = (c: HTMLCanvasElement, color: string) => {
  const pen = lasting(c.width);
  pen.drawImage(c, 0, 0);
  pen.globalCompositeOperation = "multiply";
  pen.fillStyle = color;
  pen.fillRect(0, 0, c.width, c.height);
  pen.globalCompositeOperation = "destination-in";
  pen.drawImage(c, 0, 0);
  return pen.canvas;
};
export class Picture {
  readonly day: HTMLCanvasElement[];
  readonly night: HTMLCanvasElement[];
  /** Behind others, further from the light. */
  readonly dim: HTMLCanvasElement[];
  private tints: HTMLCanvasElement[][] = [];
  constructor(
    day: HTMLCanvasElement,
    private lit: HTMLCanvasElement,
    private reach: number,
  ) {
    this.day = halved(day);
    this.night = halved(washed(day, ink(PEACH.night)));
    this.dim = halved(washed(day, ink(blend(PEACH.night, rgb("var(--sky)"), 0.42))));
  }
  /** What it looks like in the light of a burst of one colour. */
  tinted(tint: number) {
    return (this.tints[tint] ??= halved(washed(this.lit, ink(blend(RGB[tint], WHITE, 0.25)))));
  }
  /** Paints one of its versions around 0 0; one unit is `r` wide there, and `k` pixels are one step of the canvas. */
  draw(pen: CanvasRenderingContext2D, all: HTMLCanvasElement[], r: number, k: number) {
    const wide = 2 * this.reach * r;
    let i = 0;
    while (i < all.length - 1 && all[i + 1].width >= wide * k) i++;
    pen.drawImage(all[i], -wide / 2, -wide / 2, wide, wide);
  }
}

type Skin = (u: number, v: number, inside: boolean) => Rgb;
/** What a body is made of: its colour, how much light passes it, how it shines, and what its shadows are like. */
interface Look {
  skin: Skin;
  through: number;
  gloss: number;
  dusk: Rgb;
}
/** Where bodies are painted, point by point: each point knows how deep it lies, so that what is in front hides what is behind, and throws its shadow on it. */
class Studio {
  private side: number;
  private looks: Look[] = [];
  private what: Uint8Array;
  private z: Float32Array;
  private u: Float32Array;
  private v: Float32Array;
  private nx: Float32Array;
  private ny: Float32Array;
  private nz: Float32Array;
  /** One unit is `unit` pixels wide here: twice as many as in the picture. */
  private unit: number;
  constructor(
    unit = UNIT,
    private reach = REACH,
  ) {
    this.side = 4 * round(unit * reach);
    this.unit = 2 * unit;
    const n = this.side ** 2;
    this.what = new Uint8Array(n);
    this.z = new Float32Array(n).fill(-99);
    [this.u, this.v, this.nx, this.ny, this.nz] = Array.from({ length: 5 }, () => new Float32Array(n));
  }
  /** Gives the number of a look: 0 is nothing. */
  look(skin: Skin, more?: Partial<Look>) {
    return this.looks.push({ skin, through: 0.5, gloss: 0.1, dusk: [0.84, 0.44, 0.6], ...more });
  }
  /** A curved skin: `at(u, v)` is a point of it, u from 0 to 1 along and v from -1 to 1 across. */
  sheet(at: (u: number, v: number) => Spot, look: number, nu: number, nv: number, along = (q: number) => q) {
    interface Knot {
      x: number;
      y: number;
      z: number;
      u: number;
      v: number;
      n: Spot;
    }
    const { unit, side } = this;
    const net: Knot[] = [];
    const half = side / 2;
    const wide = nv + 1;
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = along(i / nu);
        const v = (2 * j) / nv - 1;
        const [x, y, z] = at(u, v);
        net.push({ x: half + x * unit, y: half + y * unit, z, u, v, n: [0, 0, 0] });
      }
    const face = ([a, b, c]: Knot[]) => {
      const px = b.x - a.x;
      const py = b.y - a.y;
      const pz = (b.z - a.z) * unit;
      const qx = c.x - a.x;
      const qy = c.y - a.y;
      const qz = (c.z - a.z) * unit;
      const n = [py * qz - pz * qy, pz * qx - px * qz, px * qy - py * qx];
      for (const p of [a, b, c]) for (let i = 0; i < 3; i++) p.n[i] += n[i];
    };
    const all: [Knot, Knot, Knot][] = [];
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = net[i * wide + j];
        const b = net[(i + 1) * wide + j];
        const c = net[(i + 1) * wide + j + 1];
        const d = net[i * wide + j + 1];
        all.push([a, b, c], [a, c, d]);
      }
    all.forEach(face);
    for (const p of net) {
      const n = hypot(...p.n) || 1;
      p.n = [p.n[0] / n, p.n[1] / n, p.n[2] / n];
    }
    for (const [a, b, c] of all) {
      const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      if (abs(area) < 1e-6) continue;
      const x0 = max(0, floor(min(a.x, b.x, c.x)));
      const x1 = min(side - 1, ceil(max(a.x, b.x, c.x)));
      const y0 = max(0, floor(min(a.y, b.y, c.y)));
      const y1 = min(side - 1, ceil(max(a.y, b.y, c.y)));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const X = x + 0.5;
          const Y = y + 0.5;
          const q = ((X - a.x) * (c.y - a.y) - (Y - a.y) * (c.x - a.x)) / area;
          const r = ((b.x - a.x) * (Y - a.y) - (b.y - a.y) * (X - a.x)) / area;
          const p = 1 - q - r;
          if (p < -0.001 || q < -0.001 || r < -0.001) continue;
          const z = p * a.z + q * b.z + r * c.z;
          const i = y * side + x;
          if (z <= this.z[i]) continue;
          this.z[i] = z;
          this.what[i] = look;
          this.u[i] = p * a.u + q * b.u + r * c.u;
          this.v[i] = p * a.v + q * b.v + r * c.v;
          this.nx[i] = p * a.n[0] + q * b.n[0] + r * c.n[0];
          this.ny[i] = p * a.n[1] + q * b.n[1] + r * c.n[1];
          this.nz[i] = p * a.n[2] + q * b.n[2] + r * c.n[2];
        }
    }
  }
  /** A small ball; many in a row are a thread. */
  ball([x, y, z]: Spot, r: number, look: number, u = 0) {
    const { unit, side } = this;
    const X = side / 2 + x * unit;
    const Y = side / 2 + y * unit;
    const R = max(0.75, r * unit);
    for (let j = max(0, floor(Y - R)); j <= min(side - 1, Y + R); j++)
      for (let i = max(0, floor(X - R)); i <= min(side - 1, X + R); i++) {
        const a = (i + 0.5 - X) / R;
        const b = (j + 0.5 - Y) / R;
        const c = 1 - a * a - b * b;
        if (c < 0) continue;
        const n = sqrt(c);
        const deep = z + n * r;
        const at = j * side + i;
        if (deep <= this.z[at]) continue;
        this.z[at] = deep;
        this.what[at] = look;
        this.u[at] = u;
        this.v[at] = b;
        this.nx[at] = a;
        this.ny[at] = b;
        this.nz[at] = n;
      }
  }
  thread(from: Spot, mid: Spot, to: Spot, r: number, look: number) {
    const n = ceil(hypot(...to.map((v, i) => v - from[i])) * this.unit * 1.1);
    for (let i = 0; i <= n; i++) {
      const q = i / n;
      const p = 1 - q;
      const [x, y, z] = from.map((v, k) => p * p * v + 2 * p * q * mid[k] + q * q * to[k]);
      this.ball([x, y, z], r, look, q);
    }
  }
  /** How much of the light from `l` is kept from a point by what stands before it. */
  private hidden(i: number, l: Spot, steps: number[]) {
    const { z, side, unit } = this;
    let sum = 0;
    for (const s of steps) {
      const at = i + round(l[0] * s) + round(l[1] * s) * side;
      const over = (z[at] ?? -99) - z[i] - (l[2] * s) / unit;
      if (over > 0.012 && over < 0.5) sum++;
    }
    return sum / steps.length;
  }
  /** The picture by night lamps, and the one in the light from below. */
  done() {
    const { side, what, looks, nx, ny, nz, u, v } = this;
    const small = side / 2;
    const sums = new Float32Array(small * small * 8);
    for (let i = 0; i < what.length; i++) {
      if (!what[i]) continue;
      const at = (floor(floor(i / side) / 2) * small + floor((i % side) / 2)) * 8;
      sums[at + 6]++;
      if ((i + floor(i / side)) % 2) continue; // Half of the points are enough for the colour
      const { skin, through, gloss, dusk } = looks[what[i] - 1];
      const inside = nz[i] > 0;
      const n = (inside ? 1 : -1) / (hypot(nx[i], ny[i], nz[i]) || 1);
      const x = nx[i] * n;
      const y = ny[i] * n;
      const z = nz[i] * n;
      const own = skin(u[i], v[i], inside);
      const l = x * LAMP[0] + y * LAMP[1] + z * LAMP[2];
      const f = x * BELOW[0] + y * BELOW[1] + z * BELOW[2];
      const shade = this.hidden(i, LAMP, [2, 4, 7, 11, 16]);
      const light = min(1, 0.36 + (1 - 0.78 * shade) * (0.84 * max(0, l) + through * 0.62 * max(0, -l)) + 0.08 * z);
      const glint = 255 * gloss * (1 - shade) * max(0, x * GLINT[0] + y * GLINT[1] + z * GLINT[2]) ** 18;
      const flash = 0.04 + (1 - 0.7 * this.hidden(i, BELOW, [3, 7, 13])) * (max(0, f) ** 1.2 + through * max(0, -f));
      for (let c = 0; c < 3; c++) {
        sums[at + c] += min(255, own[c] * (dusk[c] + (1 - dusk[c]) * light) * (0.76 + 0.24 * light) + glint);
        sums[at + 3 + c] += min(255, own[c] * flash);
      }
      sums[at + 7]++;
    }
    const [day, lit] = [0, 3].map((off) => {
      const pen = lasting(small);
      const image = pen.createImageData(small, small);
      for (let i = 0; i < small * small; i++) {
        const n = sums[i * 8 + 7];
        if (!n) continue;
        for (let k = 0; k < 3; k++) image.data[i * 4 + k] = sums[i * 8 + off + k] / n;
        image.data[i * 4 + 3] = (255 * sums[i * 8 + 6]) / 4;
      }
      pen.putImageData(image, 0, 0);
      return pen.canvas;
    });
    return new Picture(day, lit, this.reach);
  }
}
/** How wide a petal is at `u` of its length: a narrow foot, then nearly round. The petals of the peach have no notch. */
const breadth = (u: number) => 1.45 * u ** 0.62 * sqrt(max(0, 1 - u ** 3.4));
/** A petal that grows from the middle in the direction `turn` and rises by `lift`; it is hollow like a spoon, and its edge waves a little. */
function petalAt({
  turn = 0,
  lift = 0.2,
  long = 1,
  wide = 0.5,
  cup = 0.34,
  wave = 1,
  seed = 0,
  foot = 0.07,
}: Partial<Record<"turn" | "lift" | "long" | "wide" | "cup" | "wave" | "seed" | "foot", number>>) {
  const c = cos(turn);
  const s = sin(turn);
  const cl = cos(lift);
  const sl = sin(lift);
  return (u: number, v: number): Spot => {
    const half = wide * breadth(u);
    const x = half * v;
    const bend =
      long *
      (cup * (0.62 * v * v * breadth(u) ** 1.5 + 0.42 * u * u) -
        0.16 * between(0.7, 1, u) * u +
        0.035 * wave * u * u * sin(v * 4.6 + seed) +
        0.03 * wave * v * v * sin(u * 9 + seed * 2));
    const r = foot + long * u;
    const out = r * cl - bend * sl;
    return [out * c - x * s, out * s + x * c, r * sl + bend * cl];
  };
}
/** Rose at the foot, pale at the edge, with fine veins; `full` makes it deeper. */
const petalSkin =
  (full: number, seed: number): Skin =>
  (u, v, inside) => {
    let c = blend(PEACH.deep, PEACH.mid, between(0, 0.42, u + 0.05 * sin(v * 8 + seed)));
    c = blend(c, PEACH.rim, (1 - full) * between(0.26, 0.98, u + 0.08 * v * v));
    c = blend(c, PEACH.deep, 0.16 * (0.5 + 0.5 * cos(v * breadth(u) * 27 + 1.6 * sin(u * 4 + seed))) ** 6 * (1 - 0.65 * u));
    if (u > 0.93 || abs(v) > 0.9) c = blend(c, WHITE, 0.28);
    return inside ? c : blend(c, PEACH.mid, 0.4);
  };
/** Its body is turned so that the flower looks up and to the viewer (`tilt` 0: straight at the viewer), and then around to where it `face`s. */
const posed =
  (tilt: number, face: number) =>
  ([x, y, z]: Spot): Spot => {
    const y1 = y * cos(tilt) - z * sin(tilt);
    return [x * cos(face) - y1 * sin(face), x * sin(face) + y1 * cos(face), y * sin(tilt) + z * cos(tilt)];
  };

/** The green and red cup a flower grows from, of which one sees something from the side. */
const calyx = (room: Studio, pose: (at: Spot) => Spot, long: number, fat: number) =>
  room.sheet(
    (u, v) => {
      const r = fat * sin(PI * min(1, 0.16 + 0.6 * u)) ** 0.8;
      const a = v * PI;
      return pose([r * cos(a), r * sin(a), -0.22 + long * u]);
    },
    room.look((u, v) => blend(PEACH.cup, blend(PEACH.leaf, PEACH.cup, 0.45), 0.5 + 0.5 * sin(v * 15)), {
      through: 0.1,
      dusk: [0.4, 0.4, 0.5],
    }),
    6,
    18,
  );
/** Points lie closer towards the tip of a petal, which is round. */
const rounded = (q: number) => sin((q * PI) / 2);
/** `tilt` and `face`: how it is turned (see `posed`); `full`: how deep its rose is. */
interface Pose {
  tilt?: number;
  face?: number;
  seed?: number;
}
type Row = [count: number, long: number, wide: number, lift: number, cup?: number];
/** A flower: `rows` of petals [how many, long, wide, lift, cup] from outside to inside, and its threads with their pollen. */
function flowerPicture({
  tilt = 0,
  face = 0,
  rows,
  threads = 24,
  spread = 0.86,
  full = 0.25,
  seed = 1,
}: Pose & { rows: Row[]; threads?: number; spread?: number; full?: number }) {
  const room = new Studio();
  const pose = posed(tilt, face);
  const luck = (n: number) => dice(n + seed * 53);
  rows.forEach(([n, long, wide, lift, cup = 0.34], row) => {
    for (let i = 0; i < n; i++) {
      const id = row * 7 + i;
      const way = seed * 1.3 + (row * PI) / n + (i * 2 * PI) / n + 0.16 * (luck(id) - 0.5);
      const rises = lift + 0.05 * [0, 1.4, 0.4, 1.8, 0.9][i % 5] + 0.12 * (luck(id + 20) - 0.5);
      const at = petalAt({
        turn: way,
        lift: rises,
        long: long * (0.94 + 0.12 * luck(id + 40)),
        wide: wide * (0.96 + 0.12 * luck(id + 60)),
        cup: cup * (0.8 + 0.4 * luck(id + 80)),
        seed: 6 * luck(id + 100),
      });
      room.sheet(
        (u, v) => {
          const p = at(u, v);
          p[2] += 0.014 * (i % 5) * u;
          return pose(p);
        },
        room.look(petalSkin(full + 0.14 * row + 0.12 * (luck(id + 120) - 0.5), 6 * luck(id + 140))),
        13,
        10,
        rounded,
      );
    }
  });
  if (tilt > 0.6) calyx(room, pose, 0.34, 0.2);
  room.ball(
    pose([0, 0, 0.03]),
    0.085,
    room.look(() => blend(PEACH.deep, PEACH.leaf, 0.35), { through: 0, dusk: [0.3, 0.2, 0.3] }),
  );
  const silk = room.look((u) => blend(PEACH.mid, PEACH.silk, 0.35 + 0.65 * u), { through: 0.3, dusk: [0.8, 0.6, 0.7] });
  const pollen = room.look((u, v) => blend(PEACH.pollen, WHITE, 0.18 - 0.2 * v), {
    through: 0.2,
    gloss: 0.5,
    dusk: [0.62, 0.42, 0.3],
  });
  for (let i = 0; i < threads; i++) {
    const a = i * 2.39996 + 0.5 * luck(i + 200);
    const th = 0.14 + spread * sqrt((i + 0.4) / threads);
    const long = 0.36 + 0.24 * luck(i + 230);
    const at = (q: number, more: number) =>
      pose([sin(th * more) * cos(a) * long * q, sin(th * more) * sin(a) * long * q, 0.05 + cos(th * more) * long * q]);
    const end = at(1, 1.06);
    room.thread(pose([0, 0, 0.05]), at(0.55, 0.8), end, 0.011, silk);
    room.ball(end, 0.044, pollen);
    room.ball(at(1.05, 1.1), 0.034, pollen);
  }
  return room.done();
}
/** A bud: petals still rolled into one another, held by their cup. */
function budPicture({ tilt = 1.25, face = 0, long = 0.92, fat = 0.36, seed = 1 }: Pose & { long?: number; fat?: number }) {
  const room = new Studio();
  const pose = posed(tilt, face);
  room.sheet(
    (u, v) => {
      const r = fat * sin(PI * (0.06 + 0.92 * u) ** 0.86) ** 0.72;
      const a = v * PI;
      return pose([r * cos(a), r * sin(a), long * u - 0.35]);
    },
    room.look(
      (u, v) => {
        const cup = 0.24 + 0.2 * abs(cos(2.5 * v * PI + seed)) ** 1.6;
        if (u < cup) return blend(PEACH.cup, PEACH.leaf, 0.3 * between(cup - 0.12, cup, u));
        const wrap = (((v * 1.5 + u * 0.9 + seed * 0.3) % 1) + 1) % 1;
        return blend(
          blend(PEACH.deep, blend(PEACH.mid, PEACH.rim, 0.35), between(cup, 1, u)),
          wrap < 0.1 ? PEACH.deep : WHITE,
          wrap < 0.1 ? 0.6 * (1 - wrap * 6) : 0.22 * max(0, 1 - (wrap - 0.1) * 4),
        );
      },
      { through: 0.2, gloss: 0.2 },
    ),
    16,
    24,
  );
  return room.done();
}
/** A young leaf, folded along its middle, from 0 0 to the right. */
function leafPicture({ roll = 0.5, droop = 0.4, fold = 0.9, wide = 0.17, red = 0.3 }) {
  const room = new Studio();
  room.sheet(
    (u, v) => {
      const half = wide * sin(PI * u ** 0.78) ** 0.85;
      const y = half * v;
      const z = fold * half * abs(v) - droop * u * u * 0.5;
      const x = u - 0.1 * droop * u * u;
      return [x, y * cos(roll) - z * sin(roll), y * sin(roll) + z * cos(roll)];
    },
    room.look(
      (u, v) => {
        let c = blend(PEACH.leaf, WHITE, 0.14 + 0.12 * abs(v));
        c = blend(c, times(PEACH.leaf, 0.6), 0.45 * (0.5 + 0.5 * cos((u * 3 - abs(v) * 0.9) * 14)) ** 5);
        if (abs(v) < 0.1) c = blend(c, WHITE, 0.45);
        return blend(c, PEACH.cup, red * max(between(0.55, 1, u), between(0.7, 1, abs(v))));
      },
      { through: 0.75, gloss: 0.18, dusk: [0.4, 0.55, 0.45] },
    ),
    18,
    10,
  );
  return room.done();
}
/** A loose petal that turns over while it falls: `TURNS` pictures of one round. */
export const TURNS = 18;
const loosePicture = (i: number) => {
  const full = 0.16;
  const seed = 1;
  const room = new Studio(24, 0.7);
  const at = petalAt({ lift: 0, wide: 0.48, cup: 0.3, wave: 1.5, seed, foot: -0.5 });
  const a = (i * 2 * PI) / TURNS;
  const b = 0.24;
  room.sheet(
    (u, v) => {
      const [x, y, z0] = at(u, v);
      const z = z0 - 0.09;
      const y1 = y * cos(a) - z * sin(a);
      const z1 = y * sin(a) + z * cos(a);
      return [x * cos(b) + z1 * sin(b), y1, z1 * cos(b) - x * sin(b)];
    },
    room.look(petalSkin(full, seed), { through: 0.6, gloss: 0.16 }),
    12,
    10,
    rounded,
  );
  return room.done();
};

/** Each picture is painted when it is first asked for. */
const late = <T extends string>(all: Record<T, () => Picture>) => all;
const DOWN = PI;
const LEFT = -PI / 2;
const RIGHT = PI / 2;
const OPEN: Row[] = [
  [5, 1, 0.5, 0.2, 0.34],
  [5, 0.8, 0.42, 0.46, 0.42],
];
const WIDE: Row[] = [
  [5, 1, 0.5, 0.12, 0.3],
  [5, 0.82, 0.42, 0.36, 0.4],
  [4, 0.58, 0.34, 0.74, 0.5],
];
const HALF: Row[] = [
  [5, 0.84, 0.46, 0.92, 0.55],
  [5, 0.74, 0.4, 1.12, 0.6],
];
/** What grows on a branch: open flowers that look to different sides, half open ones, buds, leaves. */
const GROWN = late({
  front: () => flowerPicture({ rows: OPEN, tilt: 0.12, face: LEFT, seed: 1 }),
  full: () => flowerPicture({ rows: WIDE, tilt: 0.22, face: DOWN - 0.7, seed: 2, threads: 18, full: 0.36 }),
  left: () => flowerPicture({ rows: OPEN, tilt: 0.78, face: LEFT - 0.35, seed: 3 }),
  low: () => flowerPicture({ rows: OPEN, tilt: 0.95, face: DOWN, seed: 4 }),
  right: () => flowerPicture({ rows: OPEN, tilt: 0.7, face: RIGHT + 0.5, seed: 5 }),
  high: () => flowerPicture({ rows: OPEN, tilt: 0.8, face: LEFT + 0.9, seed: 6 }),
  half: () => flowerPicture({ rows: HALF, tilt: 1.1, face: DOWN - 0.8, seed: 7, threads: 12, spread: 0.36, full: 0.42 }),
  budLeft: () => budPicture({ face: LEFT - 0.6, seed: 1 }),
  budLow: () => budPicture({ face: DOWN + 0.3, seed: 2, long: 0.8, fat: 0.32 }),
  leaf: () => leafPicture({}),
  leafThin: () => leafPicture({ roll: -0.7, droop: 0.7, wide: 0.13, red: 0.5 }),
});
export type Growth = keyof typeof GROWN;
const done = new Map<Growth | number, Picture>();
/** The picture of something that grows, or the `n`th one of a loose petal. */
export function picture(what: Growth | number): Picture {
  let p = done.get(what);
  if (!p) {
    p = typeof what === "number" ? loosePicture(what) : GROWN[what]();
    done.set(what, p);
  }
  return p;
}
/** All of them. They take a while, so they are painted one by one before anything is shown. */
export const PICTURES: (Growth | number)[] = [...(Object.keys(GROWN) as Growth[]), ...Array.from({ length: TURNS }, (_, i) => i)];
