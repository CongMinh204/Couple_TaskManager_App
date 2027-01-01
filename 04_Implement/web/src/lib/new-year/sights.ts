import {
  across,
  area,
  box,
  CREAM,
  DIM,
  disc,
  door,
  dragons,
  DUSK,
  FLAME,
  GOLD,
  HOT,
  INKY,
  lantern,
  LIT,
  NIGHT,
  put,
  RED,
  roof,
  trace,
  up,
  WARM,
  WOOD,
  WOOD_DARK,
  WOOD_DIM,
  type Art,
} from "./drawing";
import { abs, cos, dice, max, min, mix, PI, r2, round, sin } from "./tools";

// The sights of Hanoi, drawn after photographs. Each stands on y = 0, around x = 0.

/** The Turtle Tower, seen from a corner: its long side with three doors, its short side with two. 104 wide, 127 high. */
export function turtleTower(): Art {
  const art: Art = [];
  const add = (...s: Art) => art.push(...s);
  const wall = (x0: number, xc: number, x1: number, y0: number, y1: number) =>
    add(area(box(x0, xc, y0, y1), up(y0, y1, WARM, DIM, DIM)), area(box(xc, x1, y0, y1), up(y0, y1, LIT, WARM), { lit: 1 }));
  const niches = (list: [x0: number, x1: number][], y0: number, y1: number) =>
    add(
      area(list.map(([a, b]) => box(a, b, y0, y1)).join(""), NIGHT, { o: 0.17 }),
      trace(list.map(([a, b]) => `M${a} ${y0}V${y1}H${b}`).join(""), NIGHT, 0.6, { o: 0.42, cap: "butt" }),
    );
  const doors = (list: [x: number, wide: number, high: number][], y: number, jamb: number) =>
    add(
      area(list.map(([x, w, h]) => door(x, y, w, h)).join(""), jamb > 0 ? CREAM : WARM),
      area(
        list.map(([x, w, h]) => door(x - jamb / 2, y, w - abs(jamb), h - 0.8)).join(""),
        up(y, y - max(...list.map((d) => d[2])), FLAME, mix(GOLD, 62, RED), mix(RED, 38, NIGHT)),
      ),
    );
  const ledge = (x0: number, xc: number, x1: number, y: number, h: number) =>
    add(
      area(box(x0 + 1.6, x1 - 1.6, y + 2.2, y), NIGHT, { o: 0.3 }),
      area(box(x0, xc, y, y - h), up(y, y - h, DIM, WARM)),
      area(box(xc, x1, y, y - h), up(y, y - h, WARM, LIT)),
      trace(`M${x0} ${r2(y - h * 0.45)}H${x1}`, NIGHT, 0.5, { o: 0.4 }),
      trace(`M${x0 - 0.8} ${y - h}H${x1 + 0.8}`, CREAM, 1),
    );
  const posts = (list: number[], y0: number, y1: number) =>
    add(
      area(list.map((x) => box(x - 1.5, x + 1.5, y0, y1)).join(""), up(y0, y1, WARM, LIT)),
      trace(list.map((x) => `M${r2(x - 1.9)} ${y1}h3.8`).join(""), CREAM, 1),
    );
  const streaks = (x0: number, x1: number, y: number, long: number, n: number, seed: number) =>
    add(
      trace(
        Array.from(
          { length: n },
          (_, i) => `M${r2(x0 + (x1 - x0) * dice(i + seed))} ${y}v${r2(long * (0.25 + 0.75 * dice(i * 3 + seed)))}`,
        ).join(""),
        NIGHT,
        0.7,
        { o: 0.2, cap: "butt" },
      ),
    );
  // Ground floor
  add(area(box(-52, 52, 0, -6), up(0, -6, WARM, LIT)), trace("M-52-6H52M-51.5-3H51.5", NIGHT, 0.5, { o: 0.4 }));
  wall(-49.4, -24.5, 50, -6, -37);
  streaks(-49, 49, -35, 16, 34, 11);
  niches(
    [
      [-46.4, -39],
      [-32.2, -26],
      [-15.6, -4],
      [3.4, 24.2],
      [31.4, 42.6],
    ],
    -6,
    -34.4,
  );
  doors(
    [
      [-9.8, 9, 24.6],
      [13.8, 16, 26.4],
      [37, 8.8, 24.6],
    ],
    -6,
    1.5,
  );
  doors(
    [
      [-42.7, 4.6, 18],
      [-29.1, 4.2, 18],
    ],
    -6,
    -0.9,
  );
  add(...lantern(13.2, -22.5, 2.3));
  ledge(-51.8, -24.9, 52.2, -37, 4);
  // First floor, behind a low wall of open bricks
  wall(-46.4, -21.4, 46, -44, -71);
  streaks(-46, 45, -69, 13, 30, 47);
  niches(
    [
      [-43, -37],
      [-31.2, -25.2],
      [-15.4, -5.2],
      [3.8, 19.4],
      [28.6, 38.6],
    ],
    -44,
    -68.4,
  );
  doors(
    [
      [-10.3, 7.6, 20.6],
      [11.6, 13, 22],
      [33.6, 7.6, 20.6],
    ],
    -44,
    1.2,
  );
  doors(
    [
      [-40, 3.8, 14.8],
      [-28.2, 3.8, 14.8],
    ],
    -44,
    -0.8,
  );
  add(
    area(box(-48.4, 49, -41, -46.4), up(-41, -46.4, DIM, WARM)),
    trace("M-46.5-43.9H47.5", mix(RED, 40, NIGHT), 3, { dash: "1 1", cap: "butt", o: 0.55 }),
    trace("M-48.4-46.6H49", LIT, 1.1),
  );
  posts([-47.1, -36.6, -21.8, 2.4, 25.6, 47.6], -41, -48.4);
  ledge(-48, -21.8, 47.6, -71, 3.6);
  // Second floor with the round window, and a terrace with a railing around it
  wall(-28.6, -18.2, 29.8, -74.6, -92.5);
  streaks(-28, 29, -91, 9, 16, 83);
  niches(
    [
      [-10.6, -2.6],
      [13.8, 21.8],
    ],
    -75,
    -89.6,
  );
  doors([[-23.6, 3.8, 12]], -75, -0.8);
  add(
    area(disc(5.8, -82.4, 4.7), CREAM),
    area(disc(5.4, -82.4, 3.9), up(-78.5, -86.3, FLAME, mix(GOLD, 60, RED))),
    area(box(-1.2, 12.8, -88.2, -91.2), CREAM),
    trace("M1.2-89.7h.01M5.8-89.7h.01M10.4-89.7h.01", mix(RED, 60, NIGHT), 1.9),
  );
  add(
    trace("M-43-77.2H-30M31.5-77.2H43", LIT, 3.2, { dash: ".9 .95", cap: "butt" }),
    trace("M-44-79.2H-29M30.5-79.2H44M-44-75.2H-29M30.5-75.2H44", LIT, 1.1),
  );
  posts([-44, -30.4, 31.4, 44.4], -74.6, -81);
  add(put(0.6, 0, 1, roof(32.5, -92, 8, 21, 2.6, 2.4, 0.62)));
  // Third floor under the roof with dragons
  wall(-20, -6.5, 21.4, -99.8, -108);
  add(
    area(box(-2.4, 17.4, -101.6, -106.2), NIGHT, { o: 0.2 }),
    trace("M-.5-103.9h16.5", LIT, 1.9, { dash: "1.7 1.5", cap: "butt", o: 0.8 }),
    area(disc(-13.4, -103.8, 2.4), LIT),
    area(disc(-13.4, -103.8, 1.4), mix(RED, 40, NIGHT)),
  );
  add(put(0.8, 0, 1, roof(26, -107.6, 10.6, 11, 5.8, 2.4, 1.15)));
  add(
    trace("M-10.5-118.4H12", LIT, 1.8),
    trace("M-9.6-119c-1.2-2.8 1-4.6 2.7-3.3M11.2-119c1.2-2.8-1-4.6-2.7-3.3", LIT, 1.3),
    area(`${disc(0.8, -120.6, 2.3)}${disc(0.8, -123.8, 1.4)}M.1-124.8L.8-128.4 1.5-124.8z`, FLAME),
  );
  // Green things grow on it
  const tuft = (x: number, y: number, k: number) =>
    [-1.1, -0.75, -0.4, -0.05, 0.3, 0.7, 1.05]
      .map(
        (a, i) =>
          `M${x} ${y}q${r2(2.2 * k * sin(a * 0.6))} ${r2(-3.4 * k)} ${r2(6 * k * sin(a) * (0.7 + 0.5 * dice(i + x)))} ${r2(-6 * k * cos(a) * (0.7 + 0.4 * dice(i * 3 + y)))}`,
      )
      .join("");
  add(
    trace(tuft(12, -46.4, 1) + tuft(-27, -93, 0.9) + tuft(46, -41, 0.62) + tuft(-47, -74.6, 0.6), mix(GOLD, 38, NIGHT), 0.85),
    trace(tuft(12.4, -46.4, 0.7) + tuft(-26.4, -93, 0.6), mix(GOLD, 68, NIGHT), 0.6),
  );
  return art;
}

/** For what stands on both sides. */
const both = (f: (side: number) => string) => f(-1) + f(1);

/** The pavilion of the star Khue in the Temple of Literature. 104 wide, 119 high. */
export function starPavilion(): Art {
  const art: Art = [];
  const add = (...s: Art) => art.push(...s);
  add(
    area(box(-50, 50, 0, -2.6), up(0, -2.6, DIM, WARM)),
    area(box(-46, 46, -2.6, -5), up(-2.6, -5, WARM, LIT)),
    trace("M-50-2.6H50M-46-5H46", CREAM, 0.7, { o: 0.8 }),
    area("M-15 0L-13.5-5H13.5L15 0z", LIT),
    trace("M-14.6-1.6H14.6M-14-3.3H14", NIGHT, 0.5, { o: 0.4 }),
  );
  // Through the gate: the next court, its hall and lamps
  add(
    area(box(-25, 25, -5, -44), up(-5, -44, mix(GOLD, 52, DUSK), DUSK, INKY)),
    area("M-13.5-15L-10-20H10L13.5-15H11V-5H-11V-15z", mix(RED, 34, NIGHT)),
    area(box(-7, -3, -5, -13) + box(-2, 2, -5, -13) + box(3, 7, -5, -13), FLAME),
    trace("M-14-15.2H14", GOLD, 0.6),
  );
  add(
    area(
      both((k) => box(k * 15, k * 21.5, -5, -43)),
      up(-5, -43, WARM, DIM, DUSK),
    ),
    area("M-25-44L-15-38.5H15L25-44z", WOOD_DARK),
    trace("M-20-41.3H20M-17.5-40H17.5", WOOD_DIM, 0.7),
    ...lantern(0, -34.2, 3.3),
  );
  // The four pillars, carved with clouds
  add(
    area(
      both((k) => `M${k * 38}-5L${k * 36.4}-44H${k * 25}L${k * 24.4}-5z`),
      up(-5, -44, LIT, LIT, WARM),
      { lit: 1 },
    ),
    area(
      both((k) => (k < 0 ? "M-24.4-5L-25-44H-27.2L-27-5z" : "M24.4-5L25-44H27.2L27-5z")),
      NIGHT,
      { o: 0.2 },
    ),
  );
  add(
    trace(
      both((k) => `M${k * 35.4}-9.5L${k * 34.4}-38q${-k * 1.4}-2.5 ${-k * 3}-2.5t${-k * 3} 2.5V-9.5z`),
      WARM,
      0.8,
    ),
    trace(
      both((k) =>
        [0, 1, 2, 3]
          .map(
            (i) =>
              `M${k * 33.4} ${-13 - i * 6.6}c${-k * 3.6} .4 ${-k * 4.6}-2.6 ${-k * 2.4}-3.4s${k * 2.8} 1.2 ${k * 1.2} 2.2M${k * 29.4} ${-16.4 - i * 6.6}l${k * 1.4}-1.8`,
          )
          .join(""),
      ),
      WARM,
      0.8,
    ),
  );
  add(
    area(box(-39.5, -23.5, -5, -7) + box(23.5, 39.5, -5, -7), WARM),
    area(box(-37.5, 37.5, -43, -46), up(-43, -46, WOOD, WOOD_DIM)),
    trace("M-37-43.2H37", HOT, 0.6),
  );
  // The carved edge of the upper floor, and its railing
  add(
    area(box(-45, 45, -46, -51.4), up(-46, -51.4, WOOD, WOOD_DIM), { lit: 1 }),
    trace("M-43-48q1.7-2.6 3.4 0t3.4 0" + "t3.4 0".repeat(23), GOLD, 0.8, { o: 0.9 }),
    trace("M-45.6-46H45.6M-45.6-51.4H45.6", WOOD, 1.2),
  );
  add(
    area(box(-30, 30, -51.4, -84), up(-51.4, -84, WOOD_DIM, WOOD_DARK)),
    trace(
      both((k) => [17.4, 26.4, 29.6].map((x) => `M${k * x}-52V-83`).join("")),
      WOOD_DIM,
      1.2,
    ),
    area(
      both((k) => box(k * 19.6, k * 24.2, -58, -81)),
      mix(RED, 78, NIGHT),
    ),
    trace(
      both((k) => `M${k * 21.9}-79.5V-59`),
      GOLD,
      1.9,
      { dash: "1.9 1.7", cap: "butt" },
    ),
  );
  // The round window with its rays: the star
  const ray = Array.from({ length: 16 }, (_, i) => {
    const a = (i * PI) / 8 + PI / 16;
    const r = min(15 / max(abs(cos(a)), abs(sin(a))), 19);
    return `M${r2(12.4 * cos(a))} ${r2(-67.6 + 12.4 * sin(a))}L${r2(r * cos(a))} ${r2(-67.6 + r * sin(a))}`;
  }).join("");
  add(
    area(box(-15.6, 15.6, -52, -83), mix(RED, 18, INKY)),
    trace(ray, WOOD, 1.5),
    area(disc(0, -67.6, 22), GOLD, { o: 0.09 }),
    area(disc(0, -67.6, 12), up(-56, -79.6, FLAME, GOLD, mix(GOLD, 66, RED))),
    trace(disc(0, -67.6, 12.2), WOOD, 2.3),
    trace(disc(0, -67.6, 11), mix(GOLD, 70, RED), 0.5),
  );
  add(
    area("M-3-72.5H3L3.6-64H-3.6z", mix(RED, 62, NIGHT)),
    area(box(-2.3, -0.5, -65, -71.6) + box(0.5, 2.3, -65, -71.6), CREAM),
    trace("M0-79V-72.5M-4-72.7H4M-4.2-63.8H4.2M0-63.5v3.4", mix(RED, 55, NIGHT), 1),
  );
  add(
    trace("M-43-56H43", WOOD, 7, { dash: "1 1.55", cap: "butt" }),
    trace("M-45-60.2H45M-45-52.6H45", WOOD, 1.4),
    trace("M-45-60.7H45", HOT, 0.5),
    area([-45, -30, -15.6, 15.6, 30, 45].map((x) => box(x - 1.2, x + 1.2, -51.4, -63)).join(""), up(-51.4, -63, WOOD_DIM, WOOD)),
    trace([-45, -30, -15.6, 15.6, 30, 45].map((x) => `M${x}-64h.01`).join(""), GOLD, 2.2),
  );
  // Under the eaves: brackets and rafters
  add(
    area("M-49-85.5L-30-79.5H30L49-85.5z", WOOD_DARK),
    trace(
      both((k) => `M${k * 30}-71L${k * 45}-84.5M${k * 30}-76.5L${k * 38}-84`),
      WOOD_DIM,
      1.8,
    ),
    trace(
      both((k) => [33, 36.5, 40, 43.5].map((x) => `M${k * (x - 3.5)}-80.5L${k * x}-84.8`).join("")),
      WOOD,
      0.6,
    ),
  );
  add(
    area(box(-10, 10, -79.6, -84), RED),
    trace("M-10-79.6H10V-84H-10z", GOLD, 0.7),
    trace("M-6.4-81.8H7.5", GOLD, 2.3, { dash: "2.3 2.9", cap: "butt" }),
  );
  add(
    ...roof(51, -84, 13, 31, 8.6, 3, 1.25),
    area(box(-29, 29, -96.6, -100.4), up(-96.6, -100.4, WOOD, WOOD_DIM)),
    trace("M-27.5-98.5H28", GOLD, 1.6, { dash: "2.6 1.9", cap: "butt", o: 0.8 }),
    ...roof(39, -99.6, 11, 20, 6.8, 3, 1.1),
    trace("M-20-110.9H20", LIT, 2),
    ...dragons(-111.4, 18.5, 0.72),
  );
  return art;
}

/** The pagoda on one pillar, which opens over its pond like a lotus. 116 wide, 124 high; it stands in the water. */
export function pillarPagoda(): Art {
  const art: Art = [];
  const add = (...s: Art) => art.push(...s);
  const dark = mix(RED, 22, INKY);
  const wood = mix(RED, 40, NIGHT);
  add(
    area(box(-10.5, 10.5, 1, -51), across(-10.5, 10.5, DIM, LIT, WARM, DIM), { lit: 1 }),
    trace("M-10.5-1.5H10.5M-10.5-25H10.5", NIGHT, 0.6, { o: 0.35 }),
    area(box(-10.5, 10.5, -42, -51), NIGHT, { o: 0.42 }),
  );
  // Its wooden arms
  add(
    trace(
      both((k) => `M${k * 24}-47L${k * 8}-26`),
      dark,
      4,
      { cap: "butt" },
    ),
    trace(
      both((k) => `M${k * 38}-47C${k * 32}-34 ${k * 20}-28 ${k * 8}-19.7`),
      wood,
      4.6,
      { cap: "butt" },
    ),
    trace(
      both((k) => `M${k * 36.6}-44.5C${k * 31}-33.5 ${k * 20}-27.5 ${k * 11}-21.4`),
      WARM,
      0.8,
      { o: 0.8 },
    ),
    trace("M-10.5-33V-17.5M10.5-33V-17.5", wood, 2.4, { cap: "butt" }),
  );
  add(
    area(box(-42, 42, -40.5, -44), up(-40.5, -44, wood, dark)),
    trace("M-42-40.6H42", WARM, 0.7, { o: 0.8 }),
    area(
      both((k) => box(k * 35, k * 38.4, -36.5, -51) + box(k * 21.5, k * 24.5, -38, -51)),
      wood,
    ),
    area(box(-45, 45, -47.4, -51), up(-47.4, -51, WOOD_DIM, wood)),
  );
  add(
    area(box(-49, 49, -51, -54.4), up(-51, -54.4, WOOD, WOOD_DIM), { lit: 1 }),
    trace("M-49.5-51H49.5", GOLD, 0.8),
    trace("M-47-52.7H47.5", GOLD, 1.3, { dash: "2.2 2.2", cap: "butt", o: 0.6 }),
  );
  // The shrine: light behind lattice doors
  add(
    area(box(-33, 33, -54.4, -88), up(-54.4, -88, FLAME, GOLD, mix(GOLD, 52, RED), WOOD_DARK)),
    area("M-10-54.4V-73q0-5 10-7.5 10 2.5 10 7.5V-54.4z", up(-54, -80, mix(GOLD, 30, "white"), FLAME, mix(GOLD, 74, RED))),
    area(disc(0, -69.6, 4.6), CREAM, { o: 0.75 }),
    area(
      "M-7-54.4v-5.4H7v5.4zM-4-59.8q1.2-2 2.2-4.2c-1.4-1.2-1.3-2.6-.5-3.4.2-1.7 1-2.8 2.3-3.2 1.3.4 2.1 1.5 2.3 3.2.8.8.9 2.2-.5 3.4q1 2.2 2.2 4.2z",
      mix(RED, 60, NIGHT),
    ),
    trace("M-5.8-60v-3M5.8-60v-3", RED, 1),
    trace("M-5.8-64.2v-.9M5.8-64.2v-.9", "white", 1.2),
  );
  add(
    trace(
      both((k) => [13.5, 17, 20.5, 24, 27.5, 31].map((x) => `M${k * x}-55V-84`).join("")),
      WOOD_DIM,
      0.9,
    ),
    trace("M-33-66H-11M11-66H33M-33-75H-11M11-75H33", WOOD_DIM, 0.9),
    area(
      both((k) => box(k * 10.2, k * 12.4, -54.4, -86)),
      WOOD_DIM,
    ),
    area(
      both((k) => box(k * 32, k * 35.6, -54.4, -87)),
      across(0, 1, WOOD_DIM, WOOD_DIM),
    ),
    area(
      both((k) => box(k * 43, k * 46, -54.4, -88)),
      WOOD_DIM,
    ),
  );
  add(
    area(box(-47, 47, -84.6, -88.4), up(-84.6, -88.4, WOOD, WOOD_DARK)),
    trace("M-45-86.5H46", GOLD, 1.4, { dash: "3 2.4", cap: "butt", o: 0.75 }),
  );
  add(
    trace("M-46-58.6H46", WOOD, 5.6, { dash: ".9 1.6", cap: "butt" }),
    trace("M-47.5-62.2H47.5M-47.5-55.8H47.5", WOOD, 1.4),
    trace("M-47.5-62.7H47.5", HOT, 0.5),
    area([-46.5, -24, 24, 46.5].map((x) => box(x - 1.3, x + 1.3, -54.4, -65)).join(""), WOOD),
    trace([-46.5, -24, 24, 46.5].map((x) => `M${x}-66h.01`).join(""), GOLD, 2.3),
  );
  // The great roof
  add(
    area("M-55-91L-46-86.5H46L55-91z", dark),
    ...roof(57, -88, 27, 23, 11, 3.2, 1.7),
    area(box(-24, 24, -114.6, -117.4), up(-114.6, -117.4, WARM, LIT)),
    trace("M-22-116H22", mix(RED, 45, NIGHT), 1.1, { dash: "2 1.5", cap: "butt" }),
    ...dragons(-117.4, 22, 0.86),
  );
  return art;
}

/** The gate at the end of the red bridge, with its round moon window. 28 wide, 40 high. */
export const moonGate = (): Art => [
  area(box(-10, 10, 0, -18), up(0, -18, LIT, WARM), { lit: 1 }),
  area(box(-8.8, -5.2, -3, -15) + box(5.2, 8.8, -3, -15), mix(RED, 70, NIGHT)),
  trace("M-7-13.5V-4M7-13.5V-4", GOLD, 1.3, { dash: "1.3 1.2", cap: "butt" }),
  area(door(0, 0, 7.4, 13), CREAM),
  area(door(0, 0, 6, 12), up(0, -12, FLAME, mix(RED, 44, NIGHT))),
  ...roof(14.5, -18, 5.4, 8, 3.2, 1.9, 0.62),
  area(box(-7.4, 7.4, -23, -31), up(-23, -31, LIT, WARM), { lit: 1 }),
  area(disc(0, -27, 3.4), CREAM),
  area(disc(0, -27, 2.7), up(-24.3, -29.7, FLAME, mix(GOLD, 50, RED))),
  ...roof(12, -30.6, 6.4, 4.6, 3.6, 1.9, 0.66),
  area(disc(0, -38.4, 1.3), FLAME),
];

/** The red bridge from `x0` to `x1`: `high` is how much it rises, `rail` how high its railing is, `foot` how deep it stands. */
export function redBridge(
  x0: number,
  x1: number,
  y: number,
  high: number,
  rail: number,
  bays: number,
  foot: number,
  line = 1,
): Art {
  const deck = (t: number) => y - 4 * high * t * (1 - t);
  const x = (t: number) => x0 + (x1 - x0) * t;
  const curve = (h: number) => `M${x0} ${r2(y - h)}Q${r2((x0 + x1) / 2)} ${r2(y - h - 2 * high)} ${x1} ${r2(y - h)}`;
  let posts = "";
  let cross = "";
  let legs = "";
  let knobs = "";
  let lamps = "";
  let heads = "";
  for (let i = 0; i <= bays; i++) {
    const t = i / bays;
    const px = r2(x(t));
    const d = r2(deck(t));
    posts += `M${px} ${d}V${r2(d - rail - 0.9 * line)}`;
    knobs += `M${px} ${r2(d - rail - 1.6 * line)}h.01`;
    if (i < bays) {
      const u = (i + 1) / bays;
      const qx = r2(x(u));
      const e = r2(deck(u));
      const m = r2((x(t) + x(u)) / 2);
      const f = deck((t + u) / 2);
      cross += `M${px} ${r2(d - 1)}L${qx} ${r2(e - rail * 0.72)}M${px} ${r2(d - rail * 0.72)}L${qx} ${r2(e - 1)}`;
      if (i % 2 === 0) {
        const a = r2(f + 1.8 * line);
        legs += `M${r2(m - 0.9 * line)} ${a}L${r2(m - 2.2 * line)} ${y + foot}M${r2(m + 0.9 * line)} ${a}L${r2(m + 2.2 * line)} ${y + foot}`;
        heads += `M${r2(m - 2.6 * line)} ${a}h${r2(5.2 * line)}`;
        lamps += `M${m} ${a}h.01`;
      }
    }
  }
  return [
    trace(legs, up(y + foot, y - 2 * high, mix(RED, 62, NIGHT), WOOD, HOT), 1.7 * line),
    trace(heads, WOOD, 1.6 * line),
    trace(curve(-1.6 * line), WOOD_DIM, 2.2 * line),
    trace(cross, mix(RED, 78, CREAM), 0.75 * line),
    trace(curve(rail * 0.36), WOOD, 0.7 * line),
    trace(posts, WOOD, 1.3 * line),
    trace(curve(rail), WOOD, 1.7 * line),
    trace(curve(rail + 0.5 * line), HOT, 0.55 * line),
    trace(curve(0), HOT, 1.5 * line),
    trace(knobs, GOLD, 1.7 * line),
    trace(lamps, FLAME, 4.6 * line, { o: 0.24 }),
    trace(lamps, "white", 1.4 * line),
  ];
}

/** Where the two dials of the clock are, and how narrow the one at the side looks. */
type Face = [x: number, y: number, s: number, narrow: number];
export const FACES: Face[] = [
  [-11, -29.4, 1.2, 0.38],
  [10.2, -29.6, 1.2, 1],
];
const placed = ([x, y, s, narrow]: Face) => `transform="translate(${x} ${y}) scale(${r2(s * narrow)} ${s})"`;
/** The hands of both dials: what moves lies over the picture, so that the picture itself is painted only once. */
export const dialHands = () =>
  FACES.map(
    (face) =>
      `<g ${placed(face)} stroke-linecap="round"><path data-hour d="M0 1.5V-4.4" stroke="${CREAM}" stroke-width="1.9"/><path data-minute d="M0 2V-7.4" stroke="${CREAM}" stroke-width="1.3"/><path data-second d="M0 2.6V-8.2" stroke="${GOLD}" stroke-width=".7"/><circle r="1.1" fill="${GOLD}"/></g>`,
  ).join("");
const dial = (face: Face) =>
  `<g ${placed(face)}><path d="${[1, 2, 4, 5, 7, 8, 10, 11]
    .map((i) => {
      const a = (i * PI) / 6;
      const r = 9.1 / max(abs(sin(a)), abs(cos(a)));
      const q = r - 2.5;
      return `M${r2(q * sin(a))} ${r2(-q * cos(a))}L${r2(r * sin(a))} ${r2(-r * cos(a))}`;
    })
    .join(
      "",
    )}" stroke="${CREAM}" stroke-width="1.1"/><g fill="${CREAM}" font-size="5.4" font-weight="600" text-anchor="middle"><text y="-5.2">12</text><text x="8.2" y="1.9">3</text><text y="9.4">6</text><text x="-8.2" y="1.9">9</text></g></g>`;
/** The clock on the roof of the post office: a cube with a dial on each side. 44 wide, 78 high. */
export const clockTower = (): Art => [
  area(box(-14, 14, 0, -14), across(-14, 14, DIM, DIM, WARM, WARM)),
  trace("M-3.5 0V-14M-14-4H14", NIGHT, 0.5, { o: 0.35 }),
  area(disc(4, -31, 27), GOLD, { o: 0.09 }),
  area(disc(4, -31, 20), GOLD, { o: 0.1 }),
  area("M-17.5-13.5L-4.5-12V-47L-17.5-45z", up(-12, -47, WARM, LIT)),
  area("M-4.5-12L25-13V-46L-4.5-47z", up(-12, -47, LIT, CREAM), { lit: 1 }),
  trace("M-4.5-12V-47", NIGHT, 0.6, { o: 0.35 }),
  area("M-15.5-17L-6.5-16V-43L-15.5-41.5z", mix(NIGHT, 76, "black")),
  area("M-1.8-15.5L22.2-16.2V-43L-1.8-43.6z", mix(RED, 30, INKY)),
  { html: FACES.map(dial).join("") },
  area("M-3-47.2L12-47V-52.5L-3-53z", up(-47, -53, WARM, LIT)),
  area("M-9-46.6L-3-47.2V-53L-9-52z", DIM),
  trace("M0-52.7V-47.2M4-52.7V-47.2M8-52.6V-47.2", NIGHT, 0.6, { o: 0.4 }),
  trace("M3-53V-76M-.5-61h7M.6-67h4.8", mix(GOLD, 40, NIGHT), 0.9),
  area(disc(3, -77, 1.7), RED),
];

/** The Long Bien bridge in true perspective. `at(s, y, off)` tells where a point is: `s` metres along, `y` above the river, `off` towards us. */
export const BRIDGE = {
  at: (s: number, y: number, off = 0): [x: number, y: number, scale: number] => {
    const b = (75 * PI) / 180;
    const X = 13.5 - s * cos(b) - off * sin(b);
    const Z = 130 + s * sin(b) - off * cos(b);
    return [110 + (596 * X) / Z, 274 - (596 * (y - 3.5)) / Z, 596 / Z];
  },
  deck: 8.5,
};
export function longBien(sign = 1): { far: Art; near: Art } {
  const { at, deck } = BRIDGE;
  const to = (s: number, y: number, off: number) =>
    at(s, sign * y, off)
      .slice(0, 2)
      .map(r2)
      .join(" ");
  const high = (s: number) => {
    const u = ((s % 181) + 181) % 181;
    return u <= 75
      ? 7.6 + 9.4 * abs(1 - u / 37.5) ** 1.7
      : u <= 101.6
        ? 6.3 + 10.7 * (1 - (u - 75) / 26.6) ** 1.4
        : u <= 154.4
          ? 6.3
          : 6.3 + 10.7 * ((u - 154.4) / 26.6) ** 1.4;
  };
  const nodes: number[] = [];
  for (let k = -1; k < 5; k++) {
    for (let i = 0; i < 12; i++) nodes.push(k * 181 + i * 6.25);
    for (let i = 0; i < 4; i++) nodes.push(k * 181 + 75 + i * 6.65);
    for (let i = 0; i < 8; i++) nodes.push(k * 181 + 101.6 + i * 6.6);
    for (let i = 0; i < 4; i++) nodes.push(k * 181 + 154.4 + i * 6.65);
  }
  const some = nodes.filter((s) => s > -54);
  const size = (s: number) => at(s, 0)[2];
  const bucket = (s: number) => round(Math.log2(size(s)) * 1.6);
  const truss = (off: number, main: string, thin: string, bulbs = false): Art => {
    const parts = new Map<number, { s: number; chord: string; web: string; bulb: string }>();
    some.forEach((s, i) => {
      const n = some[i + 1];
      if (n === undefined) return;
      const b = bucket(s);
      const g = parts.get(b) ?? { s, chord: "", web: "", bulb: "" };
      const h = high(s);
      const m = high(n);
      parts.set(b, g);
      g.chord += `M${to(s, deck, off)}L${to(n, deck, off)}M${to(s, deck + h, off)}L${to(n, deck + m, off)}`;
      if (h > 15) g.chord += `M${to(s, deck, off)}L${to(s, deck + h, off)}`;
      else g.web += `M${to(s, deck, off)}L${to(s, deck + h, off)}`;
      if (size(s) > 1.1)
        g.web +=
          h > 9.5 || m > 9.5
            ? `M${to(s, deck, off)}L${to(n, deck + m, off)}M${to(s, deck + h, off)}L${to(n, deck, off)}`
            : i % 2
              ? `M${to(s, deck, off)}L${to(n, deck + m, off)}`
              : `M${to(s, deck + h, off)}L${to(n, deck, off)}`;
      g.bulb += `M${to(s, deck + h + 0.3, off)}h.01`;
    });
    return [...parts.values()].flatMap((g) => {
      const k = size(g.s);
      return [
        trace(g.web, thin, max(0.22, 0.2 * k)),
        trace(g.chord, main, max(0.35, 0.42 * k)),
        ...(bulbs ? [trace(g.bulb, GOLD, max(0.8, 0.75 * k), { o: 0.3 }), trace(g.bulb, FLAME, max(0.5, 0.34 * k))] : []),
      ];
    });
  };
  const strip = (off0: number, y0: number, off1: number, y1: number, from = -54, end = 850) => {
    let a = "";
    let b = "";
    for (let s = from; s <= end; s += s < 120 ? 12 : 60) {
      a += `${a ? "L" : "M"}${to(s, y0, off0)}`;
      b = `L${to(s, y1, off1)}` + b;
    }
    return a + b + "z";
  };
  const quad = (list: [s: number, y: number, off: number][]) => `M${list.map(([s, y, off]) => to(s, y, off)).join("L")}z`;
  const piers = [0, 75, 181, 256, 362, 437, 543]
    .flatMap((s) => {
      const w = 2.4;
      return [
        area(
          quad([
            [s - w, 0, 4.6],
            [s - w, 7.4, 4.6],
            [s - w, 7.4, -4.6],
            [s - w, 0, -4.6],
          ]),
          up(276, 250, DIM, WARM),
        ),
        area(
          quad([
            [s - w, 0, 4.6],
            [s - w, 7.4, 4.6],
            [s + w, 7.4, 4.6],
            [s + w, 0, 4.6],
          ]),
          up(276, 250, mix(DIM, 60, NIGHT), DIM),
        ),
      ];
    })
    .reverse();
  const braces = some
    .filter((s) => high(s) > 8.6 && size(s) > 1)
    .map((s) => `M${to(s, deck + high(s), 2.4)}L${to(s, deck + high(s), -2.4)}`)
    .join("");
  let rail = "";
  for (let s = -54; s < 420; s += 4) rail += `M${to(s, deck, 5.6)}L${to(s, deck + 1.3, 5.6)}`;
  const steel = mix(GOLD, 34, DUSK);
  const back = mix(GOLD, 13, DUSK);
  return {
    far: [
      ...piers,
      area(strip(-5.6, deck - 1.2, 5.6, deck - 1.2), INKY),
      ...truss(-2.4, back, back),
      trace(braces, back, 0.7),
      area(strip(-2.4, deck, 2.4, deck, -54, 700), mix(NIGHT, 60, "black")),
    ],
    near: [
      ...truss(2.4, mix(GOLD, 52, DUSK), steel, true),
      area(strip(5.6, deck - 1.3, 5.6, deck + 0.1), mix(GOLD, 46, DUSK), { lit: 1 }),
      area(strip(2.6, deck, 5.6, deck), mix(NIGHT, 62, "black")),
      trace(rail, steel, 0.4),
      area(strip(5.6, deck + 1.1, 5.6, deck + 1.4, -54, 600), WARM),
    ],
  };
}
