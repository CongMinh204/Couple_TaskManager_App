import {
  across,
  area,
  box,
  CREAM,
  DIM,
  disc,
  DUSK,
  FLAME,
  GOLD,
  GREEN,
  INKY,
  LIT,
  NIGHT,
  put,
  RED,
  trace,
  up,
  WARM,
  type Art,
} from "./drawing";
import { kerb, lampPost, lamps, palm, SHORE, town, water, wood } from "./scenery";
import { BRIDGE, clockTower, longBien, moonGate, pillarPagoda, redBridge, starPavilion, turtleTower } from "./sights";
import { ceil, dice, max, min, mix, r2, type Point } from "./tools";

/*
 * Five places of Hanoi on New Year's Eve, one for each of the five tabs. All of them lie by water. In the sidebar of computers they
 * stand side by side, each 220 wide and 420 high; phones show the sight alone.
 */

// The Lake of the Returned Sword: the red bridge, its gate, and the Turtle Tower
const lakeBridge = () => redBridge(-16, 68, 278, 6.5, 8.5, 12, 9);
const islet = (): Art => [
  area("M50 283C58 277.5 68 276 82 276S104 278.5 110 283z", GREEN),
  ...wood(
    [
      [66, 262, 9],
      [100, 263, 9.5],
    ],
    277,
    71,
  ),
  put(83, 277.5, 0.98, moonGate()),
];
const island = (): Art => [
  area(
    "M80 300C92 295 104 293.2 118 293 134 291.2 160 291.2 178 292.2 194 292 208 295 217 298 221 301.5 206 304 178 304.6 120 305 96 304.2 80 300z",
    across(80, 220, INKY, mix(GOLD, 40, NIGHT), mix(GOLD, 44, NIGHT), INKY),
  ),
  put(150, 297, 1, turtleTower()),
  trace(
    Array.from(
      { length: 64 },
      (_, i) =>
        `M${r2(88 + i * 1.98)} ${r2(299.4 + 2 * dice(i))}l${r2((dice(i + 9) - 0.5) * 2.6)} ${r2(-2.2 - 3 * dice(i + 30))}`,
    ).join(""),
    mix(GOLD, 48, NIGHT),
    0.8,
  ),
  area(
    [95, 122, 158, 190, 208].map((x, i) => `M${x} 298l${[4, -3, 1, -4, -8][i]}-26h12l${[-10, -7, -9, -5, 0][i]} 26z`).join(""),
    up(298, 270, mix(GOLD, 40, "transparent"), mix(GOLD, 1, "transparent")),
  ),
  trace("M95 299.5h2M121 300.5h2M157 300.5h2M189 300h2M207 299h2", FLAME, 1.6),
];
export const lakeHouses = () =>
  town(
    [
      [-4, 13, 38, "roof"],
      [9, 10, 47, "loft"],
      [19, 13, 36, "roof"],
      [32, 10, 43],
      [42, 12, 37, "roof"],
      [54, 10, 50, "loft"],
      [64, 13, 38, "roof"],
      [77, 10, 44],
      [87, 12, 35, "roof"],
      [99, 10, 48, "loft"],
      [109, 13, 38, "roof"],
      [122, 11, 45],
      [133, 12, 36, "roof"],
      [145, 10, 47, "loft"],
      [155, 13, 37, "roof"],
      [168, 11, 44],
      [179, 13, 36, "roof"],
      [192, 10, 49, "loft"],
      [202, 12, 38, "roof"],
      [214, 10, 45],
    ],
    SHORE,
  );
const lakeShore = (): Art => {
  const houses = lakeHouses();
  return [
    area(houses.walls, "var(--near)"),
    { html: lamps(houses) },
    ...wood(
      [
        [4, 254, 13],
        [27, 257, 11],
        [48, 253, 13],
        [70, 256, 11],
        [92, 254, 12],
        [113, 257, 11],
        [134, 254, 13],
        [160, 256, 11],
        [183, 254, 13],
        [206, 253, 13],
        [224, 257, 11],
      ],
      SHORE,
      3,
    ),
    ...[16, 38, 59, 124, 172, 196].flatMap((x) => lampPost(x, SHORE, 15)),
    ...kerb(),
    water(),
  ];
};

// The Temple of Literature: the pavilion of the star Khue behind its square pond
const brickWall = (x0: number, x1: number): Art => [
  area(box(x0, x1, SHORE + 6, 249), up(278, 249, mix(GOLD, 34, mix(RED, 44, NIGHT)), mix(RED, 25, NIGHT))),
  trace(
    [253, 257, 261, 265, 269, 273].map((y, i) => `M${x0 + (i % 2) * 3} ${y}H${x1}`).join(""),
    mix(GOLD, 26, mix(RED, 30, NIGHT)),
    0.8,
    { dash: "5 1", cap: "butt", o: 0.7 },
  ),
  trace(`M${x0} 248H${x1}`, mix(DUSK, 74, "black"), 4.4, { cap: "butt" }),
  trace(`M${x0} 250H${x1}`, WARM, 1.5, { dash: ".01 2.8" }),
  trace(`M${x0} 245.7H${x1}`, WARM, 1),
];
const pondRail = (x0: number, x1: number, y: number, h = 10): Art => {
  let posts = "";
  let tiles = "";
  let caps = "";
  for (let x = x0; x <= x1; x += 22) {
    posts += box(x - 1.7, x + 1.7, y + 1, y - h - 1.4);
    caps += `M${x} ${r2(y - h - 2.4)}h.01`;
    for (let i = 0; i < 4; i++)
      tiles += `M${r2(x + 3.6 + i * 4)} ${r2(y - 2.4)}l2.8 ${r2(4.8 - h)}M${r2(x + 6.4 + i * 4)} ${r2(y - 2.4)}l-2.8 ${r2(4.8 - h)}`;
  }
  return [
    area(box(x0, x1, y, y - h), up(y, y - h, WARM, LIT)),
    trace(`M${x0 + 2} ${r2(y - h / 2)}H${x1}`, mix(GOLD, 22, NIGHT), h - 4.4, { dash: "17.4 4.6", cap: "butt" }),
    trace(tiles, mix(GOLD, 66, DUSK), 0.7),
    area(posts, up(y, y - h, WARM, LIT)),
    trace(caps, CREAM, 2.8),
    trace(`M${x0} ${r2(y - h)}H${x1}`, CREAM, 0.9),
    trace(`M${x0} ${y}H${x1}`, NIGHT, 0.6, { o: 0.4 }),
  ];
};
const pavilion = (x0: number, x1: number): Art => [
  ...brickWall(x0, x1),
  area(box(x0, x1, 288, 277), mix(GOLD, 22, INKY)),
  put(147, 279, 0.92, starPavilion()),
  ...pondRail(x0, x1, 289),
];

// The post office by the lake, whose clock the whole town looks at before midnight
/** Where its clock stands. */
export const CLOCK: Point = [148, 190];
function postOffice(x0: number, x1: number): Art {
  const top = 199;
  const piers: number[] = [];
  const art: Art = [];
  for (let x = 6 - 18 * ceil((6 - x0) / 18); x < x1; x += 18) if (x < 104 || x > 178) piers.push(x);
  let panes = "";
  let cool = "";
  let deep = "";
  let lit = "";
  let dark = "";
  for (const x of piers) {
    if (x > 84 && x < 104) continue;
    panes += box(x + 4, x + 8.4, 212, 205) + box(x + 9.6, x + 14, 212, 205);
    cool += box(x + 5.4, x + 9.4, 215.6, 213.2);
    deep += box(x + 3.4, x + 14.6, 234, 218) + box(x + 3.4, x + 14.6, 256, 240);
    for (const [foot, head, awake] of [
      [233, 221, dice(x + 5) > 0.45],
      [255, 243, dice(x + 21) > 0.5],
    ] as const) {
      const pair = box(x + 5, x + 8.6, foot, head) + box(x + 9.4, x + 13, foot, head);
      if (awake) lit += pair;
      else dark += pair;
    }
  }
  art.push(
    area(box(x0, x1, SHORE, top), up(SHORE, top, WARM, mix(GOLD, 42, DUSK), DIM), { lit: 1 }),
    area(panes, mix(GOLD, 64, RED), { o: 0.75 }),
    area(cool, LIT, { o: 0.55 }),
    area(deep, NIGHT, { o: 0.4 }),
    area(lit, FLAME, { o: 0.9 }),
    area(dark, mix(NIGHT, 80, "black"), { o: 0.7 }),
    area(piers.map((x) => box(x - 1.8, x + 1.8, SHORE, top)).join(""), up(SHORE, top, LIT, WARM), { lit: 1 }),
  );
  art.push(
    area(box(106, 178, SHORE, top), up(SHORE, top, WARM, DIM)),
    trace(
      Array.from({ length: 13 }, (_, i) => `M109 ${r2(204.5 + i * 4.7)}H176`).join(""),
      up(SHORE, top, FLAME, mix(GOLD, 74, RED)),
      3,
      { dash: "3 1.65", cap: "butt", o: 0.92 },
    ),
  );
  art.push(
    area(box(x0, x1, top + 3.4, top), NIGHT, { o: 0.34 }),
    area(box(x0, x1, top + 0.4, top - 4.4), up(top, top - 4.4, WARM, LIT)),
    trace(`M${x0} ${top - 4.4}H${x1}`, CREAM, 0.9),
    trace(`M62 ${top - 4}V166M58.5 172h7M59.5 177h5M84 ${top - 4}V181M81.5 185h5`, mix(GOLD, 34, NIGHT), 0.9),
    area(box(58, 74, top - 4.4, top - 10), DIM),
  );
  art.push(
    put(...CLOCK, 1, clockTower()),
    trace(`M112 ${top - 4}V188M140 ${top - 4}V188M178 ${top - 4}V188M206 ${top - 4}V188`, DIM, 1.4),
    area(box(103, 215, 192.6, 176.4), mix(RED, 34, INKY)),
    trace(box(103, 215, 192.6, 176.4), LIT, 1.1),
    {
      html: `<text x="159" y="188.4" font-size="11" font-weight="600" text-anchor="middle" textLength="103" lengthAdjust="spacingAndGlyphs" fill="${FLAME}" stroke="${RED}" stroke-width="1.6" paint-order="stroke" stroke-linejoin="round">BƯU ĐIỆN HÀ NỘI</text>`,
    },
  );
  return art;
}
const squareTrees = (from: number, to: number): Art => {
  const list: [number, number, number][] = [];
  for (let x = from, i = 0; x < to; x += 20 + 5 * dice(i + 60), i++)
    list.push([r2(x), r2(257 + 3 * dice(i + 70)), r2(11 + 2.5 * dice(i + 80))]);
  return wood(list, SHORE, 131);
};

// The Long Bien bridge over the Red River
export const LONG_BIEN = longBien();
export const LONG_GLASS = longBien(-1);
const farBank = (): Art => [
  area("M-1 275V270.5C20 268 40 270.5 62 269 90 267.5 120 270.5 150 269 180 268 200 270 221 269V275z", GREEN),
  trace(
    Array.from({ length: 34 }, (_, i) => `M${r2(dice(i + 400) * 220)} ${r2(270 + dice(i + 440) * 2.6)}h.01`).join(""),
    GOLD,
    1.2,
    { o: 0.8 },
  ),
];

// The pagoda on one pillar in its pond of lotus
const pagoda = (): Art => [put(150, 302, 0.97, pillarPagoda())];
export const pads = (list: [x: number, y: number, r: number][]): Art => [
  area(
    list
      .map(
        ([x, y, r]) =>
          `M${x} ${y}L${r2(x + r * 0.96)} ${r2(y - r * 0.09)}A${r} ${r2(r * 0.32)} 0 1 0 ${r2(x + r * 0.9)} ${r2(y + r * 0.14)}z`,
      )
      .join(""),
    mix(GOLD, 24, mix(NIGHT, 88, "black")),
  ),
  trace(
    list
      .map(
        ([x, y, r]) =>
          `M${r2(x - r * 0.95)} ${r2(y - r * 0.08)}A${r} ${r2(r * 0.32)} 0 0 1 ${r2(x + r * 0.7)} ${r2(y - r * 0.22)}`,
      )
      .join(""),
    mix(GOLD, 52, NIGHT),
    0.7,
  ),
];
/** The petals of a lotus, from the outer ones to the one in the middle. The outer ones are there on both sides. */
export const LOTUS: [d: string, color: string][] = [
  ["M0 0C-4 .2-7.4-1.6-8.6-4.8-5.2-5-2-3.2 0 0z", RED],
  ["M0 0C-3.8-1.4-5.8-4.4-5-7.6-2.2-6.2-.4-3.6 0 0z", mix(RED, 70, CREAM)],
  ["M0 0C-2.8-2.2-3.2-6 0-9.2 3.2-6 2.8-2.2 0 0z", mix(RED, 40, CREAM)],
];
export const lotus = (x: number, y: number, s: number) =>
  put(x, y, s, [
    area(disc(0, -4, 11), GOLD, { o: 0.14 }),
    ...LOTUS.flatMap(([d, color], n): Art => (n < 2 ? [area(d, color), put(0, 0, 1, [area(d, color)], -1)] : [area(d, color)])),
    area("M-1.2-5.5C-2-7.5-.6-8.8 0-10.5 .6-8.8 2-7.5 1.2-5.5z", FLAME),
  ]);

/** Where a pier of the bridge meets the water, `s` metres along. */
const pier = (s: number): [number, number, number, number] => {
  const spots = [-2.4, 2.4].flatMap((u) => [-4.6, 4.6].map((v) => BRIDGE.at(s + u, 0, v)));
  const xs = spots.map((p) => p[0]);
  return [min(...xs), max(...xs), SHORE, max(...spots.map((p) => p[1]))];
};

interface Place {
  /** The ground of the sidebar. */
  back: Art;
  /** The sight itself, in the sidebar (`wide`) or on a phone. */
  main: (wide: boolean) => Art;
  /** How a phone shows it. */
  view: [x: number, y: number, scale: number, flip?: -1];
  /** What the water shows: turned over at `foot`, and so much lower. */
  glass: [foot: number, squash: number, art: () => Art][];
  /** What stands in the water: nothing is mirrored there. */
  dry: [x0: number, x1: number, y0: number, y1: number][];
}
export const PLACES: Place[] = [
  {
    back: lakeShore(),
    main: () => [...islet(), ...lakeBridge(), ...island()],
    view: [199, -64.5, 0.52],
    glass: [
      [286, 0.5, lakeBridge],
      [304, 0.42, () => [put(150, 297, 1, turtleTower())]],
    ],
    dry: [
      [98, 202, SHORE, 292],
      [80, 221, 292, 305],
      [50, 98, SHORE, 283],
    ],
  },
  {
    back: [
      ...wood(
        [
          [14, 226, 23],
          [48, 234, 18],
          [210, 224, 24],
          [182, 238, 15],
          [84, 240, 13],
          [112, 243, 11],
        ],
        262,
        211,
      ),
    ],
    main: (wide) => (wide ? [...pavilion(-1, 221), water(289)] : pavilion(-134, 392)),
    view: [191, -69.4, 0.55],
    glass: [[289, 0.42, () => [put(147, 285, 0.92, starPavilion())]]],
    dry: [[-1, 221, SHORE, 290]],
  },
  {
    back: [],
    main: (wide) =>
      wide
        ? [
            ...postOffice(-1, 221),
            ...squareTrees(2, 224),
            ...[22, 66, 109, 153, 197].flatMap((x) => lampPost(x, SHORE, 18)),
            ...kerb(),
            water(),
          ]
        : [...postOffice(-138, 440), ...squareTrees(-138, 440)],
    view: [206, -36.5, 0.44],
    glass: [[SHORE, 0.42, () => [...postOffice(-1, 221), ...squareTrees(2, 224)]]],
    dry: [],
  },
  {
    back: [water(), ...farBank()],
    main: () => [...LONG_BIEN.far, ...LONG_BIEN.near],
    view: [322, -55, 0.5, -1],
    glass: [[0, 0, () => [...LONG_GLASS.far, ...LONG_GLASS.near]]],
    dry: [0, 75, 181, 256].map(pier),
  },
  {
    back: [
      ...palm(30, 268, 56, -5),
      ...palm(212, 268, 66, 3),
      ...wood(
        [
          [8, 246, 16],
          [44, 250, 14],
          [74, 252, 13],
          [196, 247, 17],
          [222, 250, 13],
          [168, 254, 12],
          [104, 255, 11],
        ],
        268,
        311,
      ),
      water(),
      ...pondRail(-1, 221, 277, 11),
    ],
    main: pagoda,
    view: [190, -72.5, 0.54],
    glass: [[302, 0.42, pagoda]],
    dry: [
      [-1, 221, SHORE, 278],
      [139.4, 160.6, 278, 302],
    ],
  },
];
