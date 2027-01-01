"use client";

import { useMemo, type CSSProperties } from "react";
import { TopEdge } from "@/components/ui/top-edge";
import type { Palette } from "@/constants/palettes";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useOffline } from "@/hooks/use-offline";
import { usePalette } from "@/hooks/use-palette";
import { useDoneShare } from "@/hooks/use-tasks";
import type { Dim, Star, Weather } from "@/lib/snow";
import { Knitting, type Knit } from "./knitting";
import { Couple, Ground, Heart, House, Moon, Pine, Smoke } from "./scenery";
import { fuller, Snowfall, useSnowLevel } from "./snowfall";

const { sin, exp, min } = Math;

// The sidebar of computers ---------------------------------------------------

/** The landscape is at the right end of its bottom, and its ground goes on to the left; the moon is at its top. */
const SIDE = { width: 220, height: 420 };
const SIDE_FROM = -20;
const nearHill = (x: number) => 322 + 9 * sin(x / 36 + 0.7) + 3 * sin(x / 13);
const farHill = (x: number) => 272 + 14 * sin(x / 41 + 3.4) + 5 * sin(x / 17);
const FAR_PINES = [[14, 0.55], [38, 0.42], [96, 0.5], [118, 0.4], [204, 0.56]];
const SIDE_STARS: Star[] = [
  [150, 18, 1], [128, 58, 0.8], [206, 92, 1.1], [16, 72, 0.8], [196, 150, 0.9], [150, 172, 1],
  [204, 214, 0.8], [176, 262, 1.1], [120, 280, 0.8], [30, 296, 1], [72, 330, 0.9], [198, 326, 1],
];

const sideWeather = (palette: Palette): Weather => ({
  density: 0.72,
  size: [0.8, 2.6],
  crystals: 0.1,
  crystalSize: [4, 6],
  speed: 1,
  floor: (x, width, height) => height - SIDE.height + nearHill(x - width + SIDE.width),
  stars: palette === "knit" ? undefined : (width) => SIDE_STARS.map(([x, y, r]) => [x + width - SIDE.width, y, r]),
});
/** Fainter behind the words, which go down to `y`. */
const under = (words: number): Dim => (_x, y) => min(1, 0.42 + Math.max(0, y - words) / 60);
const underMenu = under(277);
const underMonth = under(482);

const SIDE_KNIT: Knit = [
  { motif: "plain", color: "color-mix(in srgb, var(--cream) 16%, transparent)", times: 30 },
  { motif: "zigzag", color: "var(--cream)" },
  { motif: "hearts", color: "var(--accent-2)" },
  { motif: "dots", color: "var(--cream)" },
  { motif: "forest", color: "var(--cream)" },
  { motif: "dots", color: "var(--cream)" },
  { motif: "stars", color: "var(--cream)" },
  { motif: "hearts", color: "var(--accent-2)" },
  { motif: "zigzag", color: "var(--cream)" },
  { motif: "dots", color: "color-mix(in srgb, var(--accent) 55%, var(--cream))" },
];

/**
 * Behind the sidebar, whose words end at `--words`: a night over hills with a house and two snowmen, or a sweater.
 * `month`: the small one can be there.
 */
export function SidebarSky({ month }: { month: boolean }) {
  const palette = usePalette();
  const weather = useMemo(() => sideWeather(palette), [palette]);
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-1 hidden overflow-hidden noel:block">
      {/* In a low window what stands at the bottom sinks below it, and stays under the words. */}
      <div className="scene relative h-full min-h-[calc(var(--words)+164px)] knit:min-h-[calc(var(--words)+247px)]">
        <Snowfall weather={weather} level={useSnowLevel()} dim={month ? underMonth : underMenu} className="knit:opacity-80" />
        {/* In the corner, over the second line of the name. */}
        <Moon className="-top-3 -right-1 size-15 knit:hidden" />
        <div className="absolute right-0 -bottom-px h-[420px] w-[220px] knit:hidden">
          <svg {...SIDE} viewBox={`0 0 ${SIDE.width} ${SIDE.height}`} className="overflow-visible">
            <Ground hill={farHill} from={SIDE_FROM} {...SIDE} fill="var(--far)" />
            {FAR_PINES.map(([x, size]) => (
              <Pine key={x} x={x} y={farHill(x) + 3} size={size} bare fill="color-mix(in srgb, var(--far) 80%, var(--sky))" />
            ))}
            <Ground hill={(x) => nearHill(x) - 13 - 8 * sin(x / 52)} from={SIDE_FROM} {...SIDE} fill="color-mix(in srgb, var(--ground) 74%, var(--sky))" />
            <Pine x={24} y={316} size={1.25} />
            <Pine x={56} y={322} size={0.86} />
            <House x={136} y={322} size={1.18} />
            <Pine x={210} y={326} size={1.1} />
            <Ground hill={nearHill} from={SIDE_FROM} {...SIDE} fill="var(--ground)" />
            <Couple x={99} y={336.5} size={0.95} apart={11} />
          </svg>
          <Smoke className="top-[250px] left-[173px] size-2" />
          <Heart line className="top-[284px] left-[93px] h-[11px] w-3" />
        </div>
        <Knitting knit={SIDE_KNIT} stitches={60} unit={SIDE.width / 48} className="right-0 -bottom-1 not-knit:hidden" />
      </div>
    </div>
  );
}

// The titles of the five tabs on phones ----------------------------------------

/** The landscape is at the right end of the band; its ground goes on to the left as far as there is a screen. */
const TOP = { width: 390, height: 96 };
const LEFTMOST = -492;
const TOP_STARS: Star[] = [[196, 26, 1], [236, 44, 0.8], [280, 22, 1], [316, 40, 0.8], [22, 24, 0.9], [120, 30, 0.8], [372, 18, 1]];
/** Where the house stands the ground rises. */
const rise = (x: number) => 1 / (1 + exp(-(x - 178) / 13)) / (1 + exp((x - 276) / 11));
const topHill = (x: number) => 91.5 - 8.5 * rise(x) + (1 + 2 * rise(x)) * sin(x / 40 + 1) + 0.7 * sin(x / 15);
const behindHouse = (x: number) => min(92, topHill(x) + 2 - rise(x) * (13 + 5 * sin(x / 33)));

const topWeather = (palette: Palette): Weather => ({
  density: 1.5,
  size: [0.8, 2.3],
  crystals: 0.05,
  crystalSize: [4, 6],
  speed: 1,
  floor: (x, width, height) => height - TOP.height + topHill(x - width + TOP.width) + 3,
  stars: palette === "knit" ? undefined : (width, height) => TOP_STARS.map(([x, y, r]) => [x + width - TOP.width, y + height - TOP.height, r]),
});
const behindTitle: Dim = (x, y, _width, height) => (x < 170 && y > height - 52 ? 0.45 : 1);

const TOP_KNIT: Knit = [
  { motif: "hearts", color: "color-mix(in srgb, var(--accent-2) 62%, var(--sky))" },
  { motif: "dots", color: "color-mix(in srgb, var(--cream) 50%, var(--sky))" },
];
const TOP_EDGE: Knit = [{ motif: "dots", color: "var(--cream)", times: 2 }];
/** Wide enough for all phones, with a heart beginning in the middle. */
const wide = { stitches: 256, unit: TOP.width / 96 };
/** Under the clock the hearts go across; beside a title they are between it and what is `right` of it. */
const beside = (right: number): CSSProperties => ({
  maskImage: `linear-gradient(#000, #000), linear-gradient(90deg, transparent 168px, #000 200px calc(100% - ${right + 32}px), transparent calc(100% - ${right}px))`,
  maskSize: "100% var(--clock), auto",
  maskRepeat: "no-repeat",
});

/**
 * Behind the title of a phone's tab, which must be `relative` and in the `night-top` class, `--top` under the edge of
 * the page. `className` has the way to the sides of the screen. `lonePine`: false when much is at the right of the
 * title. In the dark palette the sky is behind the whole screen instead.
 */
export function TitleSky({ className, lonePine = true }: { className: string; lonePine?: boolean }) {
  const palette = usePalette();
  const weather = useMemo(() => topWeather(palette), [palette]);
  return (
    <div
      aria-hidden="true"
      className={`scene scene-top absolute -top-(--top) -bottom-[9px] -z-10 hidden overflow-hidden max-[880px]:snowy:block max-[880px]:knit:block ${className}`}
    >
      <Snowfall weather={weather} level={useSnowLevel()} dim={behindTitle} className="knit:opacity-80" />
      {/* On a narrow phone a little further from the title, unless something is at its right. */}
      <svg {...TOP} viewBox={`0 0 ${TOP.width} ${TOP.height}`} className={`absolute right-0 -bottom-px overflow-visible knit:hidden ${lonePine ? "max-[374px]:-right-3" : ""}`}>
        <Ground hill={behindHouse} from={LEFTMOST} width={TOP.width} height={92} fill="color-mix(in srgb, var(--ground) 45%, var(--sky))" />
        {/* Closer to the house on a narrow phone, where the title reaches them. */}
        <g className="max-[374px]:translate-x-4">
          <Pine x={176} y={84} size={0.5} />
          <Pine x={192} y={85} size={0.7} />
        </g>
        <House x={207} y={85} size={0.58} />
        <Pine x={249} y={84} size={0.62} />
        {lonePine && <Pine x={300} y={91} size={0.42} />}
        <Ground hill={topHill} from={LEFTMOST} {...TOP} fill="var(--ground)" />
      </svg>
      <div style={beside(lonePine ? 66 : 126)} className="absolute inset-0 not-knit:hidden">
        <Knitting knit={TOP_KNIT} {...wide} className="top-2.5 left-1/2 -translate-x-1/2" />
      </div>
      <Knitting knit={TOP_EDGE} {...wide} className="-bottom-[5px] left-1/2 -translate-x-1/2 not-knit:hidden" />
    </div>
  );
}

// The page behind everything ---------------------------------------------------

/** A few large crystals, so pale that words and cards stay clear; on the dark palette white snow. */
const PAGE: Record<"light" | "dark", Record<"phone" | "computer", Weather>> = {
  light: {
    phone: { density: 0.05, size: [1, 1], crystals: 1, crystalSize: [6, 10], speed: 0.8 },
    computer: { density: 0.026, size: [1, 1], crystals: 1, crystalSize: [7, 13], speed: 0.8 },
  },
  dark: {
    phone: { density: 0.48, size: [0.8, 2.3], crystals: 0.05, crystalSize: [4, 6], speed: 1 },
    computer: { density: 0.234, size: [0.8, 2.8], crystals: 0.14, crystalSize: [7, 13], speed: 0.8 },
  },
};

/**
 * The snow behind a screen, and the colour of the browser's bar over it. `on`: Settings let it snow. `title`: phones have
 * a `TitleSky` at the top. `className` keeps it beside the sidebar.
 */
export function PageSky({ on, title = false, className = "" }: { on: boolean; title?: boolean; className?: string }) {
  const palette = usePalette();
  const light = palette === "yule" ? "dark" : "light";
  const device = useMediaQuery("(min-width: 880px)") ? "computer" : "phone";
  const share = useDoneShare();
  return (
    <>
      <TopEdge night={title && device === "phone"} line={useOffline()} />
      <div
        aria-hidden="true"
        // As high as the window ever gets: the browser's bars come and go while a phone scrolls.
        className={`pointer-events-none fixed inset-x-0 top-0 -z-10 hidden h-lvh text-(color:--drift) noel:block max-[880px]:yule:bg-[linear-gradient(var(--zenith),var(--paper)_calc(var(--clock)+var(--dusk,420px)))] ${className}`}
      >
        <Snowfall weather={PAGE[light][device]} level={!on ? 0 : light === "dark" && device === "phone" ? fuller(share) : 1} />
      </div>
    </>
  );
}
