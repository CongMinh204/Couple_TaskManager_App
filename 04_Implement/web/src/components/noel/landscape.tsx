import type { ReactNode } from "react";
import type { Dim, Weather } from "@/lib/snow";
import { Knitting, type Knit } from "./knitting";
import { Couple, Ground, Heart, House, Moon, Pine, Smoke, Snowman, type Hill } from "./scenery";
import { Snowfall } from "./snowfall";

/* The large nights around the app: the introduction, and the pages for errors (components/problem). */

const { exp, sin } = Math;
/** To a tenth of a pixel. */
export const round = (value: number) => Math.round(10 * value) / 10;
/** From 0 to 1 around `middle`. */
const rise = (x: number, middle: number, width: number) => 1 / (1 + exp(-(x - middle) / width));

/** `left` in % of the night, or any length of CSS; `top` and the radius in pixels. */
export type Light = readonly [left: number | string, top: number, r: number];
const fromLeft = (left: number | string) => (typeof left === "number" ? `${left}%` : left);

/** Stars that twinkle, and the moon. Over a sweater there are none. */
export function NightLights({ stars, moon }: { stars: Light[]; moon?: Light }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 knit:hidden">
      {stars.map(([left, top, r], i) => (
        <span
          key={i}
          style={{ left: fromLeft(left), top, width: 2 * r, height: 2 * r, animationDelay: `${-0.6 * i}s` }}
          className="absolute animate-[twinkle_3.4s_ease-in-out_infinite] rounded-full bg-snow"
        />
      ))}
      {moon && <Moon style={{ left: fromLeft(moon[0]), top: moon[1] - 2 * moon[2], width: 4 * moon[2] }} className="-translate-x-1/2" />}
    </div>
  );
}

/**
 * A night as large as its parent, which must be positioned: `children` are its lights and what stands on the ground, and
 * snow falls over them. Words go in a `night` after it.
 */
export function AtNight({ snow, dim, level = 1, children }: { snow: Weather; dim: Dim; level?: number; children: ReactNode }) {
  return (
    <div aria-hidden="true" className="scene absolute inset-0 overflow-hidden">
      {children}
      <Snowfall weather={snow} level={level} dim={dim} />
    </div>
  );
}

interface Land {
  width: number;
  height: number;
  /** Three rows of hills, and how far apart the points of their lines are. */
  near: Hill;
  middle: Hill;
  far: Hill;
  step: number;
  /** Their ground goes on to the left from here, where the window is wider. */
  from?: number;
  farPines: [x: number, size: number][];
  /** `down`: how much lower than the near hill they stand. */
  pines: [x: number, down: number, size: number][];
  house: { x: number; y: number; size: number; smoke: number };
}

/** The snow behind that of the front. */
export const BEHIND = "color-mix(in srgb, var(--ground) 74%, var(--sky))";
/** The colour of the pines on the hills far away. */
export const SHADE = "color-mix(in srgb, var(--far) 80%, var(--sky))";

/** At the bottom of a night. `className` says how wide it is, and on which side it stays when the window is smaller. */
function Landscape({ land, className, before, children }: { land: Land; className: string; before: ReactNode; children?: ReactNode }) {
  const { width, height, near, middle, far, step, from = 0, farPines, pines, house } = land;
  const box = { from, width, height, step };
  const at = (x: number, y: number) => ({ left: `${(100 * x) / width}%`, top: `${(100 * y) / height}%` });
  return (
    <div aria-hidden="true" style={{ aspectRatio: `${width} / ${height}` }} className={`absolute -bottom-px knit:hidden ${className}`}>
      <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 size-full overflow-visible">
        <Ground {...box} hill={far} fill="var(--far)" />
        {farPines.map(([x, size]) => (
          <Pine key={x} x={x} y={round(far(x) + 4)} size={size} bare fill={SHADE} trunk={SHADE} />
        ))}
        <Ground {...box} hill={middle} fill={BEHIND} />
        {pines.map(([x, down, size]) => (
          <Pine key={x} x={x} y={round(near(x) + down)} size={size} />
        ))}
        <House {...house} />
        <Ground {...box} hill={near} fill="var(--ground)" />
        {before}
      </svg>
      <Smoke
        style={{ ...at(house.x + 35 * house.size, house.y - 60 * house.size), width: house.smoke, height: house.smoke }}
        className="-translate-1/2"
      />
      {children}
    </div>
  );
}

const heroNear: Hill = (x) => 338 + 13 * sin(x / 150 + 0.4) + 5 * sin(x / 53) - 46 * rise(x, 1330, 70);
const HERO: Land = {
  width: 1920,
  height: 430,
  near: heroNear,
  middle: (x) => heroNear(x) - 26 - 17 * sin(x / 128 + 2),
  far: (x) => 226 + 30 * sin(x / 175 + 1.2) + 11 * sin(x / 61) - 14 * rise(x, 1200, 90),
  step: 12,
  farPines: [[60, 1.2], [128, 0.9], [420, 1.1], [742, 1.25], [806, 0.9], [1120, 1], [1240, 1.3], [1300, 0.9], [1560, 1.1], [1870, 1.2]],
  pines: [[74, 4, 2.1], [150, 8, 1.4], [318, 4, 1.7], [560, 6, 1.9], [636, 10, 1.25], [1010, 6, 1.5], [1470, 4, 1.7], [1882, 4, 2.7], [1822, 8, 1.8]],
  house: { x: 1636, y: round(heroNear(1660) + 6), size: 2.3, smoke: 15 },
};

/** Seen from its right end: one snowman is on the way, the other waits at the house. */
export function WayHome() {
  return (
    <Landscape
      land={HERO}
      className="right-0 w-[max(100%,1920px)]"
      before={
        <>
          <Snowman x={866} y={round(heroNear(866) + 24)} size={2} scarf="var(--accent-2)" hat="var(--berry)" />
          <Snowman x={1540} y={round(heroNear(1540) + 26)} size={2} scarf="var(--berry)" hat="var(--accent-2)" look={-1} />
        </>
      }
    />
  );
}

const endNear: Hill = (x) => 330 + 10 * sin(x / 130 + 0.9) + 4 * sin(x / 47) - 34 * exp(-(((x - 960) / 210) ** 2));
const END: Land = {
  width: 1920,
  height: 430,
  near: endNear,
  middle: (x) => endNear(x) - 24 - 18 * sin(x / 140 + 0.4),
  far: (x) => 214 + 28 * sin(x / 190 + 0.4) + 12 * sin(x / 71),
  step: 12,
  farPines: [[230, 1.2], [300, 0.9], [510, 1.1], [720, 1.3], [782, 0.9], [1130, 1.2], [1660, 1.1], [1720, 1.4]],
  pines: [[60, 6, 2.6], [140, 10, 1.7], [356, 6, 2.1], [420, 10, 1.4], [604, 6, 1.7], [1196, 8, 1.5], [1492, 8, 1.5], [1560, 4, 2.3], [1790, 6, 2.7], [1868, 10, 1.8]],
  house: { x: 1272, y: round(endNear(1300) + 8), size: 2.7, smoke: 15 },
};

/** Seen from its middle: the two of them together, the house behind. */
export function AtHome() {
  const y = round(endNear(960) + 30);
  return (
    <Landscape land={END} className="left-1/2 w-[max(100%,1920px)] -translate-x-1/2" before={<Couple x={960} y={y} size={2.5} apart={29} facing />}>
      <Heart line style={{ top: `${(100 * (y - 146.8)) / END.height}%` }} className="left-1/2 w-[43px] -translate-x-1/2" />
    </Landscape>
  );
}

const smallNear: Hill = (x) => 116 + 4 * sin(x / 34 + 0.5) + 2 * sin(x / 13) - 8 * rise(x, 205, 16);
const SMALL: Land = {
  width: 390,
  height: 150,
  near: smallNear,
  middle: (x) => smallNear(x) - 11 - 6 * sin(x / 37 + 2.4),
  far: (x) => 70 + 9 * sin(x / 43 + 0.6) + 4 * sin(x / 17),
  step: 5,
  from: -500,
  farPines: [[98, 0.5], [122, 0.38], [190, 0.46], [318, 0.52]],
  pines: [[24, 3, 1.05], [52, 5, 0.7], [232, 3, 0.72], [368, 3, 1.08], [342, 6, 0.74]],
  house: { x: 272, y: round(smallNear(290) + 4), size: 0.92, smoke: 8 },
};

/** The same on phones. */
export function SmallHome() {
  return (
    <Landscape
      land={SMALL}
      className="right-0 w-[clamp(390px,100%,460px)]"
      before={<Couple x={156} y={round(smallNear(156) + 13)} size={0.94} apart={11.5} facing />}
    />
  );
}

/** The next page begins as a line of drifts at the bottom of a night. `className` has their size. */
export function Drifts({ seed, className }: { seed: number; className: string }) {
  return (
    <svg viewBox="0 0 1920 70" preserveAspectRatio="none" aria-hidden="true" className={`absolute -bottom-px left-0 max-w-none ${className}`}>
      <Ground hill={(x) => 26 + 14 * sin(x / 170 + seed) + 6 * sin((2.9 * x) / 170 + seed)} width={1920} height={70} step={12} fill="var(--base-paper)" />
    </svg>
  );
}

const DRIPS = [
  "M0-2V10C10 17 66 19 83 11C93 17 150 19 167 9C175 14 216 16 228 9C242 11 317 13 339 7C346 17 382 19 393 9C399 18 432 21 442 11C454 20 522 22 542 6C548 13 580 14 589 5C597 11 638 12 651 5C661 15 718 17 735 10C745 19 806 21 823 8C835 17 904 19 924 7C939 30 1026 33 1052 10C1064 15 1135 17 1156 6C1164 9 1211 10 1225 10C1235 21 1288 24 1304 7C1319 27 1404 30 1429 5C1436 20 1479 22 1492 8C1507 18 1593 20 1618 5C1630 22 1696 25 1716 7C1722 11 1758 12 1769 11C1782 12 1856 13 1877 6C1884 8 1921 9 1931 10C1939 15 1980 16 1992 8C1999 17 2041 19 2054 6C2065 11 2133 13 2152 8C2160 11 2203 12 2216 11C2229 15 2305 17 2328 10C2335 13 2378 14 2391 10C2403 11 2470 12 2490 11C2497 11 2540 12 2553 10C2562 12 2612 14 2626 5V-2z",
  "M0-2V10C15 28 97 32 122 10C128 14 164 16 175 8C185 11 246 12 264 6C274 12 330 13 347 8C352 7 385 8 395 9C404 16 459 18 475 9C484 9 536 10 551 10C562 20 626 22 645 9C660 17 745 19 771 10C780 17 832 19 847 9C855 9 904 10 919 8C931 20 1002 22 1023 8C1035 12 1102 14 1122 6C1131 20 1180 22 1195 6C1201 8 1239 9 1250 5C1258 16 1305 18 1319 10C1327 13 1377 15 1392 7C1400 19 1448 21 1463 8C1471 9 1516 10 1530 10C1542 24 1613 27 1634 6C1645 24 1706 27 1725 9C1739 14 1823 15 1848 11C1854 12 1889 13 1899 5C1912 22 1989 25 2011 11C2025 27 2101 30 2123 8C2138 25 2225 28 2250 7C2265 18 2351 20 2376 6C2382 13 2418 14 2428 6C2443 28 2526 32 2551 6C2557 14 2594 15 2605 6V-2z",
];

/** Snow that hangs over the upper edge of a night, as it lies on dark buttons (`SnowCap`). */
export function Drips({ look }: { look: 0 | 1 }) {
  return (
    <svg
      viewBox="0 0 2600 60"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute -top-px left-0 h-10 w-[1612px] max-w-none overflow-visible fill-(--base-paper) min-[880px]:h-[60px] min-[880px]:w-[max(100%,2600px)] yule:hidden"
    >
      <path d={DRIPS[look]} />
    </svg>
  );
}

/** Bands of a sweater at the bottom of a night, as wide as any window. */
export const BANDS: Knit = [
  { motif: "zigzag", color: "var(--cream)" },
  { motif: "hearts", color: "var(--accent-2)" },
  { motif: "dots", color: "var(--cream)" },
  { motif: "forest", color: "var(--cream)" },
  { motif: "dots", color: "var(--cream)" },
  { motif: "stars", color: "var(--cream)" },
  { motif: "hearts", color: "var(--accent-2)" },
  { motif: "zigzag", color: "var(--cream)" },
];
/** Above them only a stitch here and there. */
export const plainRows = (times: number): Knit => [{ motif: "plain", color: "color-mix(in srgb, var(--cream) 16%, var(--sky))", times }];

/** `unit`: the pixels of a stitch, 3 or so on phones. `className` has its place. */
export function Sweater({ knit = BANDS, unit = 4.6, className = "-bottom-1" }: { knit?: Knit; unit?: number; className?: string }) {
  // The middle of the window is at the same stitch as on the boards.
  return <Knitting knit={knit} stitches={unit < 4 ? 304 : 816} unit={unit} className={`left-1/2 -translate-x-1/2 not-knit:hidden ${className}`} />;
}
