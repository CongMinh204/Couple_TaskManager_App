import { abs, floor, mix, r2, tone } from "./tools";

/*
 * A shape is a path with its paint. It becomes SVG for the page, and is painted on a canvas for what the water shows and for the
 * light of the fireworks. All colours are mixes of the four of the palette.
 */
export const NIGHT = "var(--sky)";
export const GOLD = "var(--accent-2)";
export const RED = "var(--accent)";
export const CREAM = "var(--cream)";
export const DUSK = mix(NIGHT, 72, RED);
export const INKY = mix(NIGHT, 46, "black");
export const GREEN = mix(NIGHT, 60, "black");
export const FLAME = mix(GOLD, 76, "white");
export const HORIZON = mix(NIGHT, 74, RED);
/** Stone in lamp light, from bright to dark. */
export const LIT = mix(CREAM, 58, GOLD);
export const WARM = mix(GOLD, 58, DUSK);
export const DIM = mix(GOLD, 26, DUSK);
/** Red wood in the same light. */
export const HOT = mix(RED, 48, CREAM);
export const WOOD = mix(RED, 86, GOLD);
export const WOOD_DIM = mix(RED, 58, NIGHT);
export const WOOD_DARK = mix(RED, 27, NIGHT);

/** One colour, or several along a line. */
type Paint = string | { at: [x0: number, y0: number, x1: number, y1: number]; stops: string[] };
interface Path {
  d: string;
  fill?: Paint;
  stroke?: Paint;
  width?: number;
  o?: number;
  dash?: string;
  cap?: "butt";
  /** The light of the fireworks falls on it. */ lit?: 1;
  path?: Path2D;
}
interface Group {
  art: Art;
  x: number;
  y: number;
  s: number;
  flip: number;
}
/** What only the page needs, and no canvas. */
interface Markup {
  html: string;
}
export type Art = (Path | Group | Markup)[];
type More = Omit<Path, "d">;

export const area = (d: string, fill: Paint, o?: More): Path => ({ d, fill, ...o });
export const trace = (d: string, stroke: Paint, width: number, o?: More): Path => ({ d, stroke, width, ...o });
/** Paint that changes from `y0` to `y1`, or from `x0` to `x1`. */
export const up = (y0: number, y1: number, ...stops: string[]): Paint => ({ at: [0, y0, 0, y1], stops });
export const across = (x0: number, x1: number, ...stops: string[]): Paint => ({ at: [x0, 0, x1, 0], stops });
export const put = (x: number, y: number, s: number, art: Art, flip = 1): Group => ({ x, y, s, flip, art });
export const box = (x0: number, x1: number, y0: number, y1: number) => `M${r2(x0)} ${r2(y0)}V${r2(y1)}H${r2(x1)}V${r2(y0)}z`;
export const disc = (x: number, y: number, r: number) =>
  `M${r2(x - r)} ${r2(y)}a${r} ${r} 0 1 0 ${r2(2 * r)} 0a${r} ${r} 0 1 0 ${r2(-2 * r)} 0z`;
/** A door with a round top; `x y` the middle of its foot. */
export const door = (x: number, y: number, w: number, h: number) =>
  `M${r2(x - w / 2)} ${r2(y)}v${r2(-(h - w * 0.62))}q0 ${r2(-w * 0.42)} ${r2(w / 2)} ${r2(-w * 0.62)} ${r2(w / 2)} ${r2(w * 0.2)} ${r2(w / 2)} ${r2(w * 0.62)}v${r2(h - w * 0.62)}z`;

let fades = 0;
/** The shapes as SVG. */
export function markup(art: Art): string {
  let defs = "";
  const paint = (p: Paint) => {
    if (typeof p === "string") return p;
    const id = `new-year-${++fades}`;
    const [x1, y1, x2, y2] = p.at;
    defs += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${p.stops.map((c, i) => `<stop offset="${r2(i / (p.stops.length - 1))}" stop-color="${c}"/>`).join("")}</linearGradient>`;
    return `url(#${id})`;
  };
  const draw = (s: Art[number]): string => {
    if ("html" in s) return s.html;
    if ("art" in s)
      return `<g transform="translate(${r2(s.x)} ${r2(s.y)}) scale(${r2(s.s * s.flip)} ${r2(s.s)})">${s.art.map(draw).join("")}</g>`;
    const stroke = s.stroke
      ? ` stroke="${paint(s.stroke)}" stroke-width="${r2(s.width ?? 1)}" stroke-linecap="${s.cap ?? "round"}" stroke-linejoin="round"${s.dash ? ` stroke-dasharray="${s.dash}"` : ""}`
      : "";
    return `<path d="${s.d}" fill="${s.fill ? paint(s.fill) : "none"}"${stroke}${s.o ? ` opacity="${s.o}"` : ""}/>`;
  };
  const body = art.map(draw).join("");
  return (defs && `<defs>${defs}</defs>`) + body;
}
/** The shapes on a canvas. */
export function print(pen: CanvasRenderingContext2D, art: Art) {
  const paint = (p: Paint) => {
    if (typeof p === "string") return tone(p);
    const g = pen.createLinearGradient(...p.at);
    p.stops.forEach((c, i) => g.addColorStop(i / (p.stops.length - 1), tone(c)));
    return g;
  };
  for (const s of art) {
    if ("html" in s) continue;
    if ("art" in s) {
      pen.save();
      pen.translate(s.x, s.y);
      pen.scale(s.s * s.flip, s.s);
      print(pen, s.art);
      pen.restore();
      continue;
    }
    const path = (s.path ??= new Path2D(s.d));
    pen.globalAlpha = s.o ?? 1;
    if (s.fill) {
      pen.fillStyle = paint(s.fill);
      pen.fill(path);
    }
    if (s.stroke) {
      pen.strokeStyle = paint(s.stroke);
      pen.lineWidth = s.width ?? 1;
      pen.lineCap = s.cap ?? "round";
      pen.lineJoin = "round";
      pen.setLineDash(s.dash ? s.dash.split(" ").map(Number) : []);
      pen.stroke(path);
    }
  }
  pen.globalAlpha = 1;
}
/** Where the light of the fireworks falls. */
export function litPart(art: Art, at = new DOMMatrix(), out = new Path2D()): Path2D {
  for (const s of art) {
    if ("art" in s) litPart(s.art, at.translate(s.x, s.y).scale(s.s * s.flip, s.s), out);
    else if ("lit" in s) out.addPath(new Path2D(s.d), at);
  }
  return out;
}

/** A roof of round tiles whose corners turn up: `w` half its width, `y` its eaves, `h` its height, `top` half its ridge, `lift` how far the corners rise. */
export function roof(w: number, y: number, h: number, top: number, lift: number, step = 3, curl = 1): Art {
  const eave = (x: number) => y - lift * abs(x / w) ** 3.6;
  const hip = (x: number) => (abs(x) <= top ? y - h : y - lift - (h - lift) * ((w - abs(x)) / (w - top)) ** 1.5);
  let low = "";
  let high = "";
  let tiles = "";
  let ends = "";
  let sides = "";
  const n = 28;
  const m = floor((w - 1.5) / step);
  for (let i = 0; i <= n; i++) {
    const x = -w + (2 * w * i) / n;
    low += `${i ? "L" : "M"}${r2(x)} ${r2(eave(x))}`;
    high += `L${r2(-x)} ${r2(hip(x))}`;
  }
  for (let i = -m; i <= m; i++) {
    const x = i * step;
    tiles += `M${r2(x)} ${r2(eave(x) - 1)}V${r2(hip(x) + 0.4)}`;
    ends += `M${r2(x)} ${r2(eave(x) - 0.2)}h.01`;
  }
  for (const k of [-1, 1])
    for (let i = 0; i <= 9; i++) {
      const x = w + ((top - w) * i) / 9;
      sides += `${i ? "L" : "M"}${r2(k * x)} ${r2(hip(x))}`;
    }
  const tip = (k: number) =>
    `M${r2(k * w)} ${r2(y - lift)}c${r2(k * 2 * curl)} ${r2(-0.8 * curl)} ${r2(k * 3.2 * curl)} ${r2(-3.2 * curl)} ${r2(k * 1.8 * curl)} ${r2(-4.8 * curl)} ${r2(-k * 1.4 * curl)} ${r2(-1.3 * curl)} ${r2(-k * 3.2 * curl)} ${r2(0.2 * curl)} ${r2(-k * 2.2 * curl)} ${r2(1.9 * curl)}`;
  return [
    area(low + high + "z", up(y, y - h, mix(DUSK, 80, "black"), mix(DUSK, 58, "black")), { lit: 1 }),
    trace(tiles, mix(GOLD, 30, DUSK), step * 0.27, { o: 0.75 }),
    trace(low, DIM, 1.7),
    trace(ends, LIT, step * 0.5),
    trace(sides, WARM, 1.5),
    trace(tip(1) + tip(-1), LIT, 1.25 * curl),
  ];
}
const dragon = (x: number, y: number, s: number, flip = 1) =>
  put(
    x,
    y,
    s,
    [
      trace("M1.5-9.6C-1.9-8.5-1.9-3.5 1.2-2.2 4.3-1 5-4.9 7.5-4.9 10-4.9 10-1 12.5-1.2 14.6-1.4 14.9-4 14.2-6.6", LIT, 1.9),
      trace("M3.6-2.2l-1.5 2.3M11.4-1.6l-1 1.7M-1-5l-1.9-.5M-.4-7.7l-1.7-1.3M5.2-4.2l-.7-2M7.7-5l.2-2M9.9-3.6l1.4-1.5", LIT, 0.9),
      area("M12.6-7.6L14.5-9.5 17-9.3 19.8-8.1 17.7-7.4 19-5.9 15.6-5.4 13.2-5.9z", LIT),
      trace("M14.2-9.3c-.9-1.5-2.1-2.1-3.4-2", LIT, 0.9),
    ],
    flip,
  );
/** Two dragons that look at the moon, as on every old ridge. */
export const dragons = (y: number, half: number, s = 1): Art => [
  dragon(-half, y, s),
  dragon(half, y, s, -1),
  area(disc(0, y - 4.4 * s, 2.5 * s), FLAME),
  trace(
    `M0 ${r2(y - 7.6 * s)}v${r2(-2.6 * s)}M${r2(-2.4 * s)} ${r2(y - 7 * s)}l${r2(-0.9 * s)} ${r2(-2 * s)}M${r2(2.4 * s)} ${r2(y - 7 * s)}l${r2(0.9 * s)} ${r2(-2 * s)}`,
    GOLD,
    1.1 * s,
  ),
];
export const lantern = (x: number, y: number, r: number): Art => [
  trace(`M${x} ${r2(y - r * 1.9)}V${r2(y - r)}`, LIT, 0.5),
  area(disc(x, y, r * 1.9), GOLD, { o: 0.13 }),
  area(
    `M${r2(x - r)} ${y}c0 ${r2(-r * 1.15)} ${r2(2 * r)} ${r2(-r * 1.15)} ${r2(2 * r)} 0s${r2(-2 * r)} ${r2(r * 1.15)} ${r2(-2 * r)} 0z`,
    up(y + r, y - r, HOT, RED),
  ),
  trace(
    `M${r2(x - r * 0.45)} ${r2(y - r * 0.86)}h${r2(r * 0.9)}M${r2(x - r * 0.45)} ${r2(y + r * 0.86)}h${r2(r * 0.9)}M${x} ${r2(y + r)}v${r2(r * 1.3)}`,
    GOLD,
    r * 0.26,
  ),
];
