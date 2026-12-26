import type { ReactNode } from "react";
import { Knitting, type Knit } from "@/components/noel/knitting";
import { AtNight, BANDS, BEHIND, NightLights, round, SHADE, Sweater, type Light } from "@/components/noel/landscape";
import { NightBar } from "@/components/noel/night-bar";
import { Ground, House, Pine, Smoke, Snowman, type Hill } from "@/components/noel/scenery";
import { acrossWords, downWords, snowfall } from "@/components/noel/weather";

/* The nights behind the pages for errors: a string of lights with a bulb that is out, the same without power, and a
   signpost that does not know the way either. */

const { atan2, exp, hypot, PI, sin, sqrt } = Math;

export type Problem = "screen" | "data" | "address";

// What stands on the snow ------------------------------------------------------

const PLANK = "#a9713f";
const BEAM = "#8a5630";
const WIRE = "color-mix(in srgb, var(--cream) 45%, var(--sky))";
const OFF = "color-mix(in srgb, var(--cream) 40%, transparent)";

/** What stands around one point of the ground: `left` in % of the width, `bottom` in pixels. */
function Group({ left, bottom, scale = 1, children }: { left: number; bottom: number; scale?: number; children: ReactNode }) {
  return (
    <div style={{ left: `${round(left)}%`, bottom: round(bottom), scale }} className="absolute size-px origin-top-left">
      {children}
    </div>
  );
}
/** A drawing from that point on: up is negative. */
const Drawing = ({ children }: { children: ReactNode }) => (
  <svg width={1} height={1} className="absolute top-0 left-0 overflow-visible">
    {children}
  </svg>
);

/** The light around a bulb, whose radius is `r`. */
function Glow({ x, y, r, color, soft, delay = 0 }: { x: number; y: number; r: number; color: string; soft: number; delay?: number }) {
  const part = (share: number) => `color-mix(in srgb, ${color} ${round(100 * soft * share)}%, transparent)`;
  const background = `radial-gradient(closest-side, ${part(0.52)} 62%, ${part(0.28)} 64%)`;
  return (
    <span
      style={{ left: x - r, top: y - r, width: 2 * r, height: 2 * r, background, animationDelay: `${delay}s` }}
      className="absolute animate-[twinkle_2.6s_ease-in-out_infinite] rounded-full [--dim:0.41]"
    />
  );
}

/** It hangs down from its place. Without a `color` it is out. */
function Bulb({ color, at }: { color?: string; at: string }) {
  return (
    <g transform={at} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M0 2.5C4.6 5 5.3 11 0 15-5.3 11-4.6 5 0 2.5z"
        fill={color ?? "color-mix(in srgb, var(--cream) 20%, var(--sky))"}
        stroke={color ? "none" : OFF}
      />
      {color ? (
        <path d="M-1.8 6.5c-.7 1.5-.7 3 0 4.5" stroke="white" strokeWidth={1.2} opacity={0.7} />
      ) : (
        <path d="M-1.7 9.6l1.1-2.6 1.2 2.6 1.1-2.6" stroke={OFF} strokeWidth={0.7} />
      )}
      <rect x={-2.5} width={5} height={4} rx={1} fill={WIRE} />
    </g>
  );
}

/** A twig with two fingers. */
const Arm = ({ d }: { d: string }) => <path d={d} stroke="#7a4a2b" strokeWidth={3.2} strokeLinecap="round" fill="none" />;

const BULBS: [x: number, y: number, color: string][] = [
  [-207.3, -204.2, "var(--accent)"],
  [-124.1, -174.3, "var(--accent-2)"],
  [-38.1, -162.7, "var(--cream)"],
  [53.6, -169.3, "var(--accent)"],
  [159.4, -203.9, "var(--accent-2)"],
];
/** The one that is out while the others have power. */
const BROKEN = 3;

/** Two tall pines with a string of lights between them. */
function LightString({ power }: { power: boolean }) {
  return (
    <>
      <Drawing>
        <Pine x={-262} y={6} size={5} />
        <Pine x={250} y={8} size={5.6} />
        <Pine x={306} y={14} size={2.6} />
        <path d="M-262 -236C-134 -138 96 -124 248 -262" stroke={WIRE} strokeWidth={3} strokeLinecap="round" fill="none" />
      </Drawing>
      {power &&
        BULBS.map(([x, y, color], i) => i !== BROKEN && <Glow key={i} x={x} y={y + 26.4} r={49.5} color={color} soft={0.7} delay={-0.45 * i} />)}
      <Drawing>
        {BULBS.map(([x, y, color], i) => {
          const on = power && i !== BROKEN;
          return <Bulb key={i} color={on ? color : undefined} at={`translate(${x} ${y})${power && !on ? " rotate(14)" : ""} scale(3.3)`} />;
        })}
      </Drawing>
    </>
  );
}

/** One of them on a small ladder at the bulb that is out. */
const Repair = () => (
  <Drawing>
    <g strokeLinecap="round">
      <path d="M-38 2L-12 -68M42 2L16 -68" stroke={BEAM} strokeWidth={5} />
      <path d="M-25 6L-15 -70M29 6L19 -70" stroke={PLANK} strokeWidth={6} />
      <path d="M-22.4 -14H26.4M-18.9 -40H22.9" stroke={BEAM} strokeWidth={6} />
    </g>
    <rect x={-22} y={-77} width={48} height={9} rx={3} fill={PLANK} />
    <Snowman x={2} y={-74} size={1.95} scarf="var(--berry)" hat="var(--accent-2)" />
    <Arm d="M15 -108L43 -132M35.2 -125.3l1-8.9M35.2 -125.3l9 .4" />
  </Drawing>
);

/** The other one brings a new bulb. */
const NewBulb = () => (
  <>
    <Drawing>
      <Snowman x={-96} y={12} size={1.95} scarf="var(--accent-2)" hat="var(--berry)" />
      <Arm d="M-83 -26L-51 -24M-60 -24.6l7-5.7M-60 -24.6l6.2 6.5" />
    </Drawing>
    <Glow x={-51} y={-40.8} r={37.5} color="var(--accent-2)" soft={0.8} />
    <Drawing>
      <Bulb color="var(--accent-2)" at="translate(-48 -58) rotate(10) scale(2.5) rotate(180 0 7.5)" />
    </Drawing>
  </>
);

/** The plug lies on the snow, and the two of them have found it. The cable is in `currentColor`. */
const Unplugged = () => (
  <Drawing>
    <path d="M40 16V-62" stroke={BEAM} strokeWidth={9} strokeLinecap="round" />
    <rect x={18} y={-84} width={44} height={42} rx={8} fill="var(--cream)" stroke="var(--sky)" strokeWidth={2} />
    <circle cx={32} cy={-63} r={3.4} fill="var(--sky)" />
    <circle cx={48} cy={-63} r={3.4} fill="var(--sky)" />
    <path d="M16-84q4-9 12-7 6-6 13-1 9-4 12 2 9-1 11 6z" fill="var(--snow)" />
    <path d="M306 20C288 48 246 30 216 40S168 46 150 36" stroke="currentColor" strokeWidth={3} strokeLinecap="round" fill="none" />
    <g transform="translate(128 32) rotate(12)">
      <path d="M-20-6h-11M-20 6h-11" stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      <path d="M-20-12h20q12 0 16 8h6v8h-6q-4 8-16 8h-20z" fill="currentColor" />
    </g>
    <Snowman x={-94} y={20} size={1.95} scarf="var(--accent-2)" hat="var(--berry)" />
    <Snowman x={-30} y={24} size={1.95} scarf="var(--berry)" hat="var(--accent-2)" />
  </Drawing>
);

/** A plank with a question mark. `way`: it points to the right, or -1 to the left. */
function Sign({ at, way }: { at: string; way: 1 | -1 }) {
  return (
    <g transform={at}>
      <g transform={`scale(${way} 1)`}>
        <path d="M-64 -21H44L64 0L44 21H-64q-4 0-4-4v-34q0-4 4-4z" fill={PLANK} />
        <path d="M-62 -21q10-9 24-6 12-8 26-1 14-6 26 0 12-4 22 7z" fill="var(--snow)" />
      </g>
      <text x={-6 * way} y={9} textAnchor="middle" fontSize={26} fontWeight={700} fill="#fff6e6">
        ?
      </text>
    </g>
  );
}

const Signpost = () => (
  <Drawing>
    <path d="M0 14V-216" stroke={BEAM} strokeWidth={13} strokeLinecap="round" />
    <path d="M-12-214q2-12 12-12t12 12q-6 5-12 1-6 4-12-1z" fill="var(--snow)" />
    <Sign at="translate(20 -176) rotate(-5)" way={1} />
    <Sign at="translate(-20 -118) rotate(4)" way={-1} />
    <Snowman x={-96} y={14} size={1.95} scarf="var(--accent-2)" hat="var(--berry)" look={-1} />
    <Snowman x={98} y={16} size={1.95} scarf="var(--berry)" hat="var(--accent-2)" />
  </Drawing>
);

// The ground -------------------------------------------------------------------

type Point = readonly [x: number, y: number];

interface View {
  /** The width of its board: wider windows stretch the hills. */
  width: number;
  /** How high the snow is, in pixels. */
  low: number;
  /** What the picture is about: where it stands, in % of the width, and its size. */
  spot: number;
  scale: number;
  house?: Point;
  /** Pines that stand alone: the place in %, and the size. */
  pines: Point[];
  farPines: Point[];
  stars: Light[];
  moon?: Light;
  /** The hills begin as high as those of the sidebar end, and with the other half of its last pine. */
  beside?: boolean;
  /** Where someone has walked, from the house and on to the signpost: points beside each of them, up from the snow. */
  way?: { fromHouse: Point[]; toSign: Point[]; step: number; apart: number };
}

/** How high the three rows of hills are above the lower edge, at a place in % of the width. */
function hillsOf({ width, low, beside }: View) {
  const meet = (line: Hill, height: number): Hill => (beside ? (t) => line(t) + (height - line(0)) * exp(-((t / 10) ** 2)) : line);
  const steep = sqrt(width / 1280);
  const near = meet((t) => low + 7 * sin(0.07 * t + 0.6) + 3 * sin(0.19 * t), 96.5);
  const middle = meet((t) => near(t) + 16 * steep + 11 * sin(0.09 * t + 2.2), 102.5);
  const far = meet((t) => near(t) + 88 * steep + 24 * sin(0.062 * t + 0.4) + 9 * sin(0.17 * t), 138);
  return { near, middle, far };
}

/** From one edge to the other. */
const Hills = ({ line, fill }: { line: Hill; fill: string }) => (
  <svg viewBox="0 0 1000 420" preserveAspectRatio="none" className="absolute -bottom-px left-0 h-[420px] w-full">
    <Ground hill={(x) => 420 - line(x / 10)} width={1000} height={420} step={10} fill={fill} />
  </svg>
);

/** On a smooth line through these points: one foot, then the other. */
function footprints(points: Point[], step: number, apart: number) {
  const prints: [x: number, y: number, turn: number][] = [];
  let last = points[0];
  let gone = step;
  let side = 1;
  for (let i = 0; i < points.length - 1; i++) {
    const [b, c] = [points[i], points[i + 1]];
    const [a, d] = [points[i - 1] ?? b, points[i + 2] ?? c];
    for (let part = 0; part < 40; part++) {
      const t = part / 40;
      const at = (n: 0 | 1) =>
        0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t ** 2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3);
      const next: Point = [at(0), at(1)];
      const [dx, dy] = [next[0] - last[0], next[1] - last[1]];
      const long = hypot(dx, dy);
      gone += long;
      if (long && gone >= step) {
        [gone, side] = [0, -side];
        // The ground is seen from the side, so they are closer to each other across it.
        prints.push([last[0] - (dy / long) * apart * side, last[1] + (dx / long) * apart * side * 0.7, (atan2(dy, dx) * 180) / PI]);
      }
      last = next;
    }
  }
  return prints;
}

function Tracks({ view: { width, low, spot, house, way } }: { view: View }) {
  if (!way || !house) return null;
  const from = (left: number) => ([x, y]: Point): Point => [(left * width) / 100 + x, 20 - y];
  const points = [...way.fromHouse.map(from(house[0])), ...way.toSign.map(from(spot))];
  return (
    <svg
      viewBox={`0 0 ${width} ${low + 20}`}
      preserveAspectRatio="none"
      style={{ height: low + 20 }}
      fill="color-mix(in srgb, var(--ground) 80%, var(--sky))"
      className="absolute bottom-0 left-0 w-full overflow-visible"
    >
      {footprints(points, way.step, way.apart).map(([x, y, turn], i) => (
        <ellipse key={i} rx={6} ry={3.3} transform={`translate(${round(x)} ${round(y)}) rotate(${Math.round(turn)})`} />
      ))}
    </svg>
  );
}

// The picture ------------------------------------------------------------------

/** What it is about: a part of it is behind the snow in front, or behind the sweater, and a part before it. */
const BACK = {
  screen: (
    <>
      <LightString power />
      <Repair />
    </>
  ),
  data: (
    <>
      <LightString power={false} />
      <Drawing>
        <path d="M248 -262C330 -210 352 -80 306 20" stroke={WIRE} strokeWidth={3} fill="none" />
      </Drawing>
    </>
  ),
  address: null,
} satisfies Record<Problem, ReactNode>;
const FRONT = { screen: <NewBulb />, data: <Unplugged />, address: <Signpost /> } satisfies Record<Problem, ReactNode>;

const DOTS: Knit[number] = { motif: "dots", color: "var(--cream)" };
/** Its upper edge is the ground, however many bands there is room for. */
const GROUND_KNIT: Knit = [{ ...DOTS, times: 3 }, ...BANDS.slice(1), DOTS, { motif: "forest", color: "var(--cream)" }];

function HomeAt({ left, bottom, size, lit }: { left: number; bottom: number; size: number; lit: boolean }) {
  return (
    <Group left={left} bottom={bottom} scale={size}>
      <Drawing>
        <House x={-23} y={0} size={1} lit={lit} />
      </Drawing>
      {lit && <Smoke className="top-[-60px] left-3 size-[6.4px] -translate-1/2" />}
      <Drawing>
        <Pine x={34} y={3 / size} size={0.95} />
        <Pine x={-36} y={4 / size} size={0.7} />
      </Drawing>
    </Group>
  );
}

/** `knitLow`: how high the sweater is. */
function Picture({ problem, view, knitLow = view.low }: { problem: Problem; view: View; knitLow?: number }) {
  const { spot, scale, house, pines, farPines, stars, moon, beside } = view;
  const { near, middle, far } = hillsOf(view);
  // Beside the sidebar the ground of the group is as high as without the way down to it.
  const ground = view.low + 7 * sin(0.07 * spot + 0.6) + 3 * sin(0.19 * spot);
  const under = problem === "address" ? 6 : 4;
  const lit = problem !== "data";
  return (
    <>
      <NightLights stars={stars} moon={moon} />
      <div className="absolute inset-0 text-(color:--sky) knit:hidden">
        <Hills line={far} fill="var(--far)" />
        {farPines.map(([left, size]) => (
          <Group key={left} left={left} bottom={far(left) - 4} scale={size}>
            <Drawing>
              <Pine x={0} y={0} size={1} bare fill={SHADE} trunk={SHADE} />
            </Drawing>
          </Group>
        ))}
        <Hills line={middle} fill={BEHIND} />
        {house && <HomeAt left={house[0]} bottom={near(house[0]) - 5} size={house[1]} lit={lit} />}
        {pines.map(([left, size]) => (
          <Group key={left} left={left} bottom={near(left) - 5} scale={size}>
            <Drawing>
              <Pine x={0} y={0} size={1} />
            </Drawing>
          </Group>
        ))}
        {beside && (
          <Group left={0} bottom={93}>
            <Drawing>
              <Pine x={-10} y={0} size={1.1} />
            </Drawing>
          </Group>
        )}
        <Group left={spot} bottom={ground - under} scale={scale}>
          {BACK[problem]}
        </Group>
        <Hills line={near} fill="var(--ground)" />
        {problem === "address" && <Tracks view={view} />}
        <Group left={spot} bottom={ground - under} scale={scale}>
          {FRONT[problem]}
        </Group>
      </div>
      <div className="absolute inset-0 text-(color:--cream) not-knit:hidden">
        {house && <HomeAt left={house[0]} bottom={knitLow - 4} size={house[1]} lit={lit} />}
        <Group left={spot} bottom={knitLow - under} scale={scale}>
          {BACK[problem]}
        </Group>
        {beside ? (
          <Knitting knit={[...BANDS, DOTS]} stitches={816} unit={220 / 48} className="-bottom-1 left-0" />
        ) : (
          <div style={{ height: knitLow }} className="absolute inset-x-0 bottom-0 overflow-hidden">
            <Sweater knit={GROUND_KNIT} unit={view.width < 880 ? 3 : 4.6} className="top-0" />
          </div>
        )}
        <Group left={spot} bottom={knitLow - under} scale={scale}>
          {FRONT[problem]}
        </Group>
      </div>
    </>
  );
}

const COMPUTER = {
  width: 1280,
  scale: 1,
  farPines: [[6, 1.1], [30, 1.25], [34.5, 0.85], [52, 1], [93, 1.2]],
  // Never beside words, nor the name in a narrow window: a star that stands still there looks like a stray dot.
  stars: [[8, 114, 1.1], ["max(18%, 205px)", 56, 1.2], [29, 106, 1], [37, 46, 1.1], [57, 214, 1], [59, 70, 1.3], [69, 200, 1], [82, 52, 1], [95, 240, 1.2]],
} satisfies Partial<View>;
const PHONE = {
  width: 390,
  pines: [],
  farPines: [[30, 1.25], [93, 1.2]],
  stars: [["max(44%, 170px)", 30, 1], [62, 82, 0.9], [7, 82, 0.9], [24, 334, 1], [9, 376, 0.9], [58, 352, 1.1], [92, 338, 0.9], [74, 394, 1], [40, 432, 0.9]],
} satisfies Partial<View>;

type Device = "computer" | "phone";
const ALONE: Record<Device, View> = {
  computer: { ...COMPUTER, low: 120, spot: 72, house: [20, 2.2], pines: [[3.5, 2.3]], moon: [50, 110, 25] },
  phone: { ...PHONE, low: 150, spot: 50, scale: 0.82, moon: [85, 62, 16] },
};
/** Beside the sidebar, and on phones over the tabs. */
const IN_APP: Record<Device, View> = {
  computer: { ...COMPUTER, width: 1060, low: 118, spot: 70, pines: [[10, 2.1], [17, 1.4], [33, 1.5]], beside: true },
  phone: { ...PHONE, low: 172, spot: 53, scale: 0.8, moon: [84, 52, 15] },
};
const LOST: Record<Device, View> = {
  computer: {
    ...COMPUTER,
    low: 168,
    spot: 74,
    scale: 1.1,
    house: [13, 2.1],
    pines: [[95, 2.6], [90.5, 1.7], [56, 1.6]],
    moon: [52, 112, 25],
    way: {
      fromHouse: [[4, -18], [60, -62], [180, -104], [330, -110], [440, -74], [380, -34], [292, -56], [330, -112], [470, -128]],
      toSign: [[-230, -112], [-110, -60], [-34, -24]],
      step: 17,
      apart: 6,
    },
  },
  phone: {
    ...PHONE,
    low: 178,
    spot: 68,
    scale: 1,
    house: [15, 1.15],
    moon: [85, 62, 16],
    way: { fromHouse: [[4, -14], [2, -52], [40, -92], [104, -100]], toSign: [[-44, -72], [-16, -34]], step: 12, apart: 4 },
  },
};

const SNOW = { computer: snowfall(0.058), phone: snowfall(0.18) };
const DIM = { computer: acrossWords(0.35, [0.58, 0.42]), phone: downWords(0.35, [0.52, 0.4]) };

/** As large as its parent, which must be positioned. `inApp`: beside the sidebar. `snow`: it falls. */
export function Scene({ problem, inApp, snow }: { problem: Problem; inApp: boolean; snow: boolean }) {
  const views = problem === "address" ? LOST : inApp ? IN_APP : ALONE;
  const picture = (device: Device) => (
    <AtNight snow={SNOW[device]} dim={DIM[device]} level={snow ? 1 : 0}>
      <Picture problem={problem} view={views[device]} knitLow={inApp && device === "computer" ? 243 : undefined} />
    </AtNight>
  );
  return (
    <>
      {!inApp && <NightBar />}
      <div className="max-[880px]:hidden">{picture("computer")}</div>
      <div className="min-[880px]:hidden">{picture("phone")}</div>
    </>
  );
}
