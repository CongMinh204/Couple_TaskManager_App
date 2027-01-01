import { area, box, CREAM, disc, GOLD, GREEN, HORIZON, HOT, INKY, NIGHT, RED, trace, up, WARM, type Art } from "./drawing";
import { cos, dice, floor, max, min, mix, r2, sin } from "./tools";

/** The water's edge in all pictures of the sidebar, which are 220 wide and 420 high. */
export const SHORE = 274;

type Hill = (x: number) => number;
/** The line of the ground, and the ground below it. */
export const edge = (f: Hill, w: number, step = 4) => {
  let d = "";
  for (let x = -2; x <= w + step; x += step) d += `${d ? "L" : "M"}${x} ${f(x).toFixed(1)}`;
  return d;
};
export const ground = (f: Hill, w: number, h: number, step = 6, from = 0) => {
  let d = `M${from} ${h}`;
  for (let x = from; x <= w + step; x += step) d += `L${x} ${f(x).toFixed(1)}`;
  return d + `L${w + step} ${h}z`;
};
export const stars = (list: [x: number, y: number, r: number][]) =>
  list
    .map(
      ([x, y, r], i) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--cream)" opacity=".8"${i % 2 ? "" : ` class="ny-twinkle" style="animation-delay:${-i * 0.7}s"`}/>`,
    )
    .join("");
export const GLOW = mix(GOLD, 82, "white");

export type House = [x: number, wide: number, high: number, kind?: "roof" | "steps" | "notch" | "loft" | ""];
/** A window or a lamp: where it is, a number from 0 to 1 that tells when it is lit, and its size if it has one of its own. */
export type Pane = [x: number, y: number, n: number, wide?: number, high?: number];
/** Houses on the line `base`: their outline, and their windows. */
export function town(list: House[], base: number, step = [4.2, 5.4], pane = [1.9, 2.7]) {
  let walls = "";
  const panes: Pane[] = [];
  list.forEach(([x, w, h, kind], n) => {
    const top = base - h;
    if (kind === "roof")
      walls += `M${x} ${base}V${top + w * 0.32}L${x + w / 2} ${top}L${x + w} ${top + w * 0.32}V${base}z`; // Tiles, as in the old streets
    else if (kind === "steps")
      walls += `M${x} ${base}V${base - h * 0.74}h${w * 0.24}V${base - h * 0.9}h${w * 0.2}V${top}h${w * 0.3}V${base - h * 0.84}h${w * 0.26}V${base}z`;
    else if (kind === "notch")
      walls += `M${x} ${base}V${top}h${w * 0.36}v${h * 0.1}h${w * 0.28}v${-h * 0.1}h${w * 0.36}V${base}z`;
    else walls += `M${x} ${base}V${top}h${w}V${base}z` + (kind === "loft" ? `M${x + w * 0.2} ${top}v-4.5h${w * 0.45}v4.5z` : "");
    const columns = max(1, floor((w - 2.4) / step[0]));
    const side = (w - columns * step[0] + step[0] - pane[0]) / 2;
    const clear = kind === "roof" ? w * 0.32 : kind === "steps" ? h * 0.26 : kind === "notch" ? h * 0.1 : 0;
    for (let j = 0; (j + 1) * step[1] < h - clear - 2.5; j++)
      for (let i = 0; i < columns; i++)
        panes.push([x + side + i * step[0], base - 3.5 - j * step[1] - pane[1], dice(n * 31 + j * 7.3 + i * 1.9)]);
  });
  const draw = (some: Pane[]) =>
    some.map(([x, y, , w = pane[0], h = pane[1]]) => `M${x.toFixed(1)} ${y.toFixed(1)}h${w}v${h}h${-w}z`).join("");
  return { walls, panes, draw };
}
/** The windows behind which people are still awake. */
export const lamps = ({ panes, draw }: ReturnType<typeof town>) =>
  `<path d="${draw(panes.filter((p) => p[2] > 0.62))}" fill="${GLOW}" opacity=".86"/><path d="${draw(panes.filter((p) => p[2] > 0.46 && p[2] <= 0.62))}" fill="var(--cream)" opacity=".34"/>`;
/** The trees around the lake, and the little lamps in them. */
export function trees(from: number, to: number, base: number, size: number, seed = 0) {
  let crowns = "";
  const lights: Pane[] = [];
  for (let x = from, i = seed; x < to; x += size * (0.95 + 0.5 * dice(i + 200)), i++) {
    const r = size * (0.72 + 0.5 * dice(i));
    const y = base - r * 0.62;
    crowns += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0z`;
    for (let n = 0; n < 2; n++)
      lights.push([
        x + r * (dice(i * 3 + n) - 0.5) * 1.3,
        y - r * (dice(i * 5 + n) - 0.25) * 0.9,
        dice(i * 7 + n),
        size * 0.13,
        size * 0.13,
      ]);
  }
  return { crowns, lights };
}

/** Old trees `[x, y, r]` that stand on `base`: street lamps light them from below, and strings of lamps hang in them. */
export function wood(list: [x: number, y: number, r: number][], base: number, seed = 0): Art {
  const crown = ([x, y, r]: number[], n: number) =>
    [
      [x, y, r * 0.78],
      ...Array.from({ length: 8 }, (_, i) => {
        const a = i * 0.79 + dice(seed + n * 9 + i) * 0.5;
        return [x + r * 0.66 * cos(a), y + r * 0.5 * sin(a), r * (0.32 + 0.2 * dice(seed + n * 27 + i))];
      }),
    ]
      .map((c) => disc(c[0], c[1], r2(c[2])))
      .join("");
  const string = (dy: number, sag: number) =>
    list.map(([x, y, r]) => `M${r2(x - r * 0.8)} ${r2(y + r * dy)}q${r2(r * 0.8)} ${r2(r * sag)} ${r2(r * 1.6)} 0`).join("");
  return [
    trace(list.map(([x, y], i) => `M${x} ${base}L${r2(x + (dice(seed + i) - 0.5) * 4)} ${y}`).join(""), INKY, 2.4),
    area(
      list.map(crown).join(""),
      up(base, min(...list.map(([, y, r]) => y - r)), mix(GOLD, 25, INKY), GREEN, mix(NIGHT, 64, "black")),
    ),
    trace(string(0.02, 0.62), GOLD, 1.05, { dash: ".01 2.9", o: 0.9 }),
    trace(string(-0.42, 0.5), HOT, 1.05, { dash: ".01 3.7", o: 0.85 }),
  ];
}
/** A street lamp with three lights. */
export const lampPost = (x: number, y: number, h: number): Art => {
  const a = r2(h * 0.17);
  const r = r2(h * 0.052 + 0.5);
  const at = [
    [x, y - h],
    [x - a, y - h * 0.86],
    [x + a, y - h * 0.86],
  ];
  return [
    trace(
      `M${x} ${y}V${r2(y - h)}M${r2(x - a)} ${r2(y - h * 0.84)}q0 ${r2(h * 0.13)} ${a} ${r2(h * 0.13)}t${a} ${r2(-h * 0.13)}`,
      mix(GOLD, 20, INKY),
      r2(h * 0.03 + 0.5),
    ),
    area(disc(x, y - h * 0.9, r2(h * 0.34)), GOLD, { o: 0.13 }),
    area(at.map((p) => disc(p[0], p[1], r)).join(""), mix(CREAM, 70, GOLD)),
  ];
};
export const water = (y = SHORE) =>
  area(
    box(-1, 221, 421, y),
    up(SHORE, 420, mix(HORIZON, 86, GOLD), mix(NIGHT, 82, RED), mix(NIGHT, 86, "black"), mix(NIGHT, 84, "black")),
  );
export const kerb = (x0 = -1, x1 = 221, y = SHORE): Art => [
  area(box(x0, x1, y + 1.6, y - 1.6), mix(GOLD, 24, INKY)),
  trace(`M${x0} ${y - 1.6}H${x1}`, WARM, 0.7, { o: 0.7 }),
];
export const palm = (x: number, y: number, h: number, lean = 4): Art => [
  trace(`M${x} ${y}Q${x + lean * 0.2} ${y - h * 0.6} ${x + lean} ${y - h}`, mix(GOLD, 24, INKY), 1.8),
  trace(
    [-2.7, -2.2, -1.6, -1, -0.5, 0.1, 0.5]
      .map((a) => `M${x + lean} ${y - h}q${r2(7 * cos(a))} ${r2(7 * sin(a) - 3)} ${r2(13 * cos(a))} ${r2(10 * sin(a) + 5)}`)
      .join(""),
    mix(GOLD, 20, GREEN),
    1.8,
  ),
];

const DIGITS: Record<string, string> = {
  2: "M3 6.2C3 3.5 5 2 7.3 2s4.4 1.5 4.4 4.1C11.7 10 3.4 12.6 3 18h8.9",
  0: "M7.3 2C4.6 2 3 5.4 3 10s1.6 8 4.3 8 4.4-3.4 4.4-8S10 2 7.3 2z",
  7: "M2.9 2.3h8.8C9 7.5 7 12.5 6.3 18",
};
/** Four foil balloons, 2-0-2-7, whose strings meet in the hand at `hx hy`. */
export function balloons(x: number, y: number, s: number, hx: number, hy: number, line: number, W: number, H: number) {
  return (
    [
      ["2", -1.5, 1.5, 0],
      ["0", -0.5, -3, 1],
      ["2", 0.5, -1, 0],
      ["7", 1.5, -4.5, 1],
    ] as const
  )
    .map(([digit, at, up, rose], i) => {
      const fill = rose ? "var(--accent)" : "var(--accent-2)";
      const cx = x + at * 15.6 * s;
      const cy = y + up * s;
      const d = DIGITS[digit];
      return `<svg class="ny-sway" viewBox="0 0 ${W} ${H}" style="--hand:${hx}px ${hy}px;animation-delay:${-0.3 * i}s"><path d="M${cx} ${cy + 10 * s}Q${(cx * 0.7 + hx * 0.3).toFixed(1)} ${((cy + hy) / 2 + 8 * s).toFixed(1)} ${hx} ${hy}" fill="none" stroke="var(--cream)" stroke-width="${line}" opacity=".62"/><g transform="translate(${cx} ${cy}) scale(${s}) translate(-7.3 -10)" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="color-mix(in srgb, ${fill} 52%, var(--sky))" stroke-width="6.8"/><path d="${d}" stroke="${fill}" stroke-width="5.3"/><path d="${d}" stroke="color-mix(in srgb, ${fill} 40%, white)" stroke-width="1.3" transform="translate(-1 -1)" opacity=".85"/></g></svg>`;
    })
    .join("");
}
/** A goat that sits and looks to the right; `flip` makes it look to the left. */
const goat = (
  x: number,
  y: number,
  s: number,
  fur: string,
  scarf: string,
  flip = 1,
) => `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})"><path class="ny-tail" d="M-13-8c-4-1-5.5-4-5-7 2 1 4.5 1.5 6.5 3.5z" fill="${fur}"/><path d="M-12.5 0C-17-8-13.5-20-4.5-24.5 1-27 8.5-24 9.5-15.5L10 0z" fill="${fur}"/><path d="M-12.5 0C-17-8-13.5-20-4.5-24.5-10-17-10-7-5 0z" fill="var(--base-ink)" opacity=".1"/><path d="M2.8-13h3.9V0H2.8zM8-14h3.7V0H8z" fill="${fur}"/><path d="M2.8-13V0M7.3-12V-1" stroke="var(--base-ink)" stroke-width=".7" opacity=".28"/><path d="M-9 .2c0-5 3-7.5 6.5-7.5S3-4.5 3 .2z" fill="${fur}"/><path d="M-8.5-1c.5-4 3-6 6-6S2.7-4.5 2.8-1" fill="none" stroke="var(--base-ink)" stroke-width=".7" opacity=".28"/><path d="M2.8-2.2h3.9V.2H2.8zM8-2.2h3.7V.2H8zM-1-2h4V.2h-4z" fill="color-mix(in srgb, var(--base-ink) 72%, ${fur})"/>
  <path d="M4-38.5C3-46-3.5-50.5-10-49c4.5 1.5 6.5 5.5 6.8 12z" fill="color-mix(in srgb, var(--accent-2) 58%, var(--base-ink))"/><path d="M7.5-39.5C7.5-48 1-53.5-6-52.5c5 2 7.3 6.5 7.3 13.5z" fill="color-mix(in srgb, var(--accent-2) 78%, var(--base-ink))"/>
  <path d="M-3.5-22c-1-7 .5-13 4-16.5 3.5-3.2 8.5-2.5 11.5 1 2.5 2.8 7 5 7.3 8 .2 2.7-2.5 4-5.8 3.7-2 2.3-2.5 4.5-3 6.3-4 1.5-10 .5-14-2.5z" fill="${fur}"/><path d="M12.5-26C13.3-22 11.8-18.7 9.3-17c.4-3-.3-5.5-1.3-8.3z" fill="color-mix(in srgb, ${fur} 80%, var(--base-ink))"/><g class="ny-ear"><path d="M1.5-35C-4-36.5-8.5-34.5-10-31c4 1.6 8.5 1 12-1.5z" fill="${fur}" stroke="var(--base-ink)" stroke-opacity=".25" stroke-width=".7"/><path d="M-1-33.5c-2.5-.6-5 0-6.5 1.3" stroke="var(--accent)" stroke-width="1.2" stroke-linecap="round" opacity=".45" fill="none"/></g>
  <path d="M7.7-33.2q1.7-2 3.4 0" fill="none" stroke="var(--base-ink)" stroke-width="1.2" stroke-linecap="round"/><circle cx="8.3" cy="-29.5" r="1.8" fill="var(--accent)" opacity=".4"/><path d="M17.8-30.5l.9.8M14.8-27.3q1.5 1 3 .3" stroke="var(--base-ink)" stroke-width=".9" stroke-linecap="round" fill="none"/>
  <path d="M-5.5-22.5Q3-16.5 11.2-20.2l.3 4Q3-11.8-7-18z" fill="${scarf}"/><path d="M-1-17.3l3.7.8-1.5 8.5-4-.8z" fill="${scarf}"/><path d="M-1.9-12.5l3.9.8" stroke="var(--base-paper)" stroke-width="1" opacity=".7"/></g>`;
export const WHITE = "var(--base-paper)";
export const TAN = "color-mix(in srgb, var(--accent-2) 42%, white)";
const heart = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path class="ny-beat" d="M0 3.5C-1-1-7.5-1.5-7.5 3.5c0 4 5 7 7.5 9.5 2.5-2.5 7.5-5.5 7.5-9.5C7.5-1.5 1-1 0 3.5z" fill="var(--accent)" stroke="var(--base-paper)" stroke-width="1.4"/></g>`;
/** The two goats with their heart and the four balloons; they hop when they go on to the next place. */
export const herd = (x: number, y: number, s: number, bx: number, by: number, bs: number, line: number, W: number, H: number) =>
  `<div class="ny-drag" style="--hand:${x}px ${y - 27 * s}px;height:${H}px">${balloons(bx, by, bs, x, y - 27 * s, line, W, H)}</div><svg class="ny-herd" viewBox="0 0 ${W} ${H}" height="${H}" style="--hop:${-11 * s}px"><g class="ny-hop">${goat(x - 23 * s, y, s, WHITE, "var(--accent)")}</g><g class="ny-hop">${goat(x + 23 * s, y, s, TAN, "var(--accent-2)", -1)}</g>${s > 0.8 ? heart(x, y - 51 * s, 0.71 * s) : ""}</svg>`;
