import {
  across,
  area,
  CREAM,
  disc,
  FLAME,
  GOLD,
  GREEN,
  HORIZON,
  HOT,
  INKY,
  lantern,
  markup,
  NIGHT,
  put,
  RED,
  trace,
  up,
  WARM,
} from "./drawing";
import { TUBES } from "./moving";
import { lotus, pads, PLACES } from "./places";
import { edge, GLOW, ground, herd, lampPost, SHORE, stars, town, trees, type House, type Pane } from "./scenery";
import { dice, exp, floor, mix, r2, sin, type Point } from "./tools";

// The two pictures of the city as the page has them: the sidebar of computers, and the band behind the title on phones.

/** In front of the sidebar: the bank with the goats, and what belongs to each place. */
const bankM = (x: number) => 328 + 4 * sin(x / 38 + 0.6) + 1.2 * sin(x / 11);
const KUMQUATS: Point[] = [
  [0, -50],
  [-3.5, -44],
  [4, -43],
  [-7, -37],
  [0.5, -38],
  [7, -35],
  [-9.5, -29],
  [-3, -31],
  [4, -29],
  [10, -27],
  [-7, -22],
  [0, -23.5],
  [6.5, -21],
];
const papers = [-18, 1, 20]
  .map(
    (x, i) =>
      `<g transform="translate(${x} ${[-35, -34, -35][i]}) rotate(${[-2, 1, 2][i]})"><path d="M-6.5 0h13v19h-13z" fill="${RED}"/><path d="M-5.5 1.1h11v16.8h-11z" fill="none" stroke="${GOLD}" stroke-width=".5"/><text y="13.2" font-family="KaiTi, STKaiti, 'Kaiti SC', 'Noto Serif CJK SC', serif" font-size="10.6" text-anchor="middle" fill="${FLAME}">${"福祿壽"[i]}</text></g>`,
  )
  .join("");
/** Red papers with the three good wishes, and a kumquat tree in its pot: what every house has at the New Year. */
const stall = `<g transform="translate(158 340)"><path d="M-31 0L-28-39M35 0L32-39M-28-37Q2-32.5 32-37" fill="none" stroke="${WARM}" stroke-width="1.2" stroke-linecap="round"/>${papers}</g>${markup([put(203, 341, 1, [area("M-8.5-11H8.5L6.5 0H-6.5z", across(-8, 8, mix(RED, 60, NIGHT), RED, mix(RED, 70, NIGHT))), trace("M-9-11H9", GOLD, 2), trace("M-7.3-5H7.3", GOLD, 0.8), trace("M0-12V-18", mix(GOLD, 34, NIGHT), 2), area("M0-56C4-52 8-45 10-38 13-32 13.5-25 11-20 6-15.5-6-15.5-11-20-13.5-25-13-32-10-38-8-45-4-52 0-56z", up(-15, -56, mix(GOLD, 26, INKY), GREEN)), area(KUMQUATS.map(([x, y]) => disc(x, y, 2)).join(""), GOLD), area(KUMQUATS.map(([x, y]) => disc(x - 0.6, y - 0.6, 0.7)).join(""), FLAME), area("M0-57C-3-60-6-59-6-56.5S-2-55 0-56.5C2-55 6-54 6-56.5S3-60 0-57z", RED)])])}`;
/** Five tubes on the quay, wrapped in red paper. */
const battery = markup([
  trace("M120 339H212", mix(GOLD, 34, NIGHT), 3),
  ...TUBES.map(([x, y, , lean]) => {
    const w = 4.2;
    const foot = 340;
    const dx = -lean * (foot - y);
    return {
      html: markup([
        area(
          `M${r2(x - w)} ${y}L${r2(x + dx - w)} ${foot}H${r2(x + dx + w)}L${r2(x + w)} ${y}z`,
          across(x - w, x + w, mix(RED, 62, NIGHT), RED, mix(RED, 80, NIGHT)),
        ),
        trace(
          `M${r2(x + dx * 0.24 - w)} ${r2(y + (foot - y) * 0.24)}h${2 * w}M${r2(x + dx * 0.68 - w)} ${r2(y + (foot - y) * 0.68)}h${2 * w}`,
          GOLD,
          1.5,
          { cap: "butt" },
        ),
        trace(`M${r2(x - w)} ${y}H${r2(x + w)}`, FLAME, 1.4),
      ]),
    };
  }),
  trace("M116 335H216", mix(GOLD, 46, NIGHT), 1.6),
]);
/** A plume of reed: silk threads that hang to one side of a bent stem. */
const plume = (x: number, y: number, lean: number) => {
  const side = lean < 0 ? -1 : 1;
  const at = (q: number): Point => [x + lean * (0.5 * q + 1.1 * q * q), y - 15 * q + 2.5 * q * q];
  let core = `M${x} ${y}`;
  let silk = "";
  for (let i = 1; i <= 5; i++)
    core += `L${at(i / 5)
      .map(r2)
      .join(" ")}`;
  for (let i = 0; i < 17; i++) {
    const q = i / 17;
    const [a, b] = at(q);
    const long = (6.6 - 3.4 * q) * (0.75 + 0.5 * dice(i + x));
    const out = i % 3 ? side : -side * 0.55;
    silk += `M${r2(a)} ${r2(b)}q${r2(out * long * 0.35)} ${r2(-long * 0.8)} ${r2(out * long)} ${r2(-long * 0.42)}`;
  }
  return `<path d="${core}" fill="none" stroke="${mix(GOLD, 70, CREAM)}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".34"/><path d="${silk}" fill="none" stroke="${mix(CREAM, 78, GOLD)}" stroke-width=".85" stroke-linecap="round" opacity=".86"/>`;
};
const reeds = [
  [146, 22, 4],
  [153, 34, 6],
  [161, 27, -3],
  [169, 43, 7],
  [177, 31, 5],
  [186, 47, -5],
  [194, 35, 6],
  [202, 41, 5],
  [210, 29, -4],
  [217, 38, 5],
].map(
  ([x, h, lean]) =>
    `<g><path d="M${x} 339Q${r2(x + lean * 0.2)} ${r2(339 - h * 0.6)} ${x + lean} ${339 - h}" fill="none" stroke="${mix(GOLD, 40, NIGHT)}" stroke-width="1"/><path d="M${x} 339q${r2(-lean * 0.7)} ${r2(-h * 0.34)} ${r2(-lean * 2)} ${r2(-h * 0.4)}M${x} 339q${r2(lean * 0.4)} ${r2(-h * 0.42)} ${r2(lean * 1.7)} ${r2(-h * 0.36)}" fill="none" stroke="${mix(GOLD, 27, NIGHT)}" stroke-width="1.3" stroke-linecap="round"/>${plume(x + lean, 339 - h, lean)}</g>`,
);
const pondside = markup([
  ...pads([
    [141, 330, 15],
    [205, 326, 14],
    [172, 335, 20],
    [216, 338, 15],
    [130, 341, 13],
  ]),
  trace("M192 340Q191 326 194 316", mix(GOLD, 40, NIGHT), 1.3),
  area("M194 317C189.5 313 190.5 306 194.6 301.5 198.5 306 199 313 194 317z", mix(RED, 66, CREAM)),
  area("M194 317C191.5 313 192 307.5 194.6 303 197 307.5 197 313 194 317z", HOT),
  lotus(166, 334, 1.15),
]);
const quay = markup([
  ...lampPost(208, 340, 52),
  trace(
    Array.from(
      { length: 26 },
      (_, i) => `M${r2(130 + i * 3.6)} ${r2(332 + 2 * dice(i))}l${r2((dice(i + 4) - 0.5) * 4)} ${r2(-4 - 5 * dice(i + 8))}`,
    ).join(""),
    mix(GOLD, 34, NIGHT),
    1,
  ),
  area(Array.from({ length: 13 }, (_, i) => disc(134 + i * 7, r2(326 + 5 * dice(i + 90)), 1.7)).join(""), HOT),
  area(Array.from({ length: 13 }, (_, i) => disc(134 + i * 7, r2(326 + 5 * dice(i + 90)), 0.7)).join(""), GOLD),
  area(Array.from({ length: 11 }, (_, i) => disc(138 + i * 7.6, r2(330 + 4 * dice(i + 50)), 1.5)).join(""), GOLD),
]);
const framed = (html: string, more = "", w = 220, h = 420) => `<svg viewBox="0 0 ${w} ${h}" ${more}>${html}</svg>`;
const PROPS = [quay, stall, battery]
  .map((p) => framed(p))
  .concat(
    [155, 180, 206]
      .map((x, n) =>
        framed(
          reeds.filter((_, i) => i % 3 === n).join(""),
          `class="ny-reed" style="animation-delay:${-1.3 * n}s;transform-origin:${x}px 338px"`,
        ),
      )
      .join(""),
    framed(pondside),
  );
/** An old banyan by the lake, with lanterns in it. It passes close by on the way, just where one place ends and the next begins. */
const banyan = markup([
  trace(
    [-33, -27, -22, 21, 27, 34, 40]
      .map(
        (x, i) =>
          `M${x} 226q${[1, -1, 1, 1, -1, 1, 0][i]} 40 ${[2, 3, 1, -2, 1, -3, -1][i]} ${[74, 112, 60, 56, 112, 90, 44][i]}`,
      )
      .join(""),
    mix(GOLD, 17, INKY),
    1.5,
  ),
  area(
    "M-31 345C-21 332-17 310-17 288-17 262-24 244-43 226L-34 216C-22 226-12 232-6 222L-4 200H8L9 222C16 230 25 224 35 212L43 220C27 238 18 256 18 282 18 308 22 330 33 345z",
    across(-24, 24, mix(GOLD, 30, INKY), INKY, mix(GOLD, 20, INKY), mix(RED, 20, INKY)),
  ),
  trace(
    "M-11 338C-8 312-9 284-13 262M-3 340C-1 306-3 276-4 246M6 338C4 310 6 284 9 262M12 334C11 316 12 300 13 288",
    mix(GOLD, 36, INKY),
    0.9,
    { o: 0.8 },
  ),
  area(
    [
      [0, 176, 40],
      [-30, 188, 30],
      [32, 186, 31],
      [-50, 202, 21],
      [52, 200, 22],
      [-16, 156, 27],
      [20, 154, 28],
      [0, 204, 29],
      [-30, 212, 19],
      [32, 211, 20],
    ]
      .map(([x, y, r]) => disc(x, y, r))
      .join(""),
    up(232, 128, mix(GOLD, 24, INKY), GREEN, mix(NIGHT, 66, "black")),
  ),
  trace("M-64 196q16 22 34 2t32 2 33-1 30-3M-46 170q15 18 30 2t30 1 32-2", GOLD, 1.6, { dash: ".01 4.4", o: 0.9 }),
  trace("M-56 183q18 20 36 3t38 2 38-4", HOT, 1.6, { dash: ".01 5.2", o: 0.85 }),
  ...lantern(-45, 243, 6.2),
  ...lantern(-20, 234, 4.6),
  ...lantern(24, 238, 5.2),
  ...lantern(48, 230, 6.4),
]);

const FAR_M = town(
  Array.from({ length: 48 }, (_, i): House => {
    const h = 30 + dice(i + 340) ** 2 * 70;
    return [
      r2(i * 14 - 6),
      r2(8 + dice(i + 300) * 13),
      r2(h),
      h > 58
        ? (["steps", "notch", "loft"] as const)[floor(dice(i + 380) * 3)]
        : (["", "loft", "notch"] as const)[floor(dice(i + 380) * 3)],
    ];
  }),
  SHORE + 2,
);
/**
 * The sidebar: 220 wide, its landscape 420 high on the bottom. What moves as one piece is a picture of its own, so that it is
 * painted only once: the sky-line, the five places side by side, what stands before each of them, and the goats.
 */
export const sideMarkup = () => `<canvas class="ny-air"></canvas>
<svg class="ny-stars" viewBox="0 0 220 420" height="420">${stars([
  [150, 18, 1],
  [128, 58, 0.8],
  [16, 72, 0.8],
  [196, 150, 0.9],
  [150, 172, 1],
  [204, 214, 0.8],
  [176, 262, 1.1],
  [120, 290, 0.8],
  [30, 306, 1],
  [60, 350, 0.9],
  [204, 336, 1],
  [96, 330, 0.8],
])}</svg>
<svg class="ny-far" viewBox="0 0 660 420" width="660" height="420"><path d="${FAR_M.walls}" fill="var(--far)"/><path d="${FAR_M.draw(FAR_M.panes.filter((p) => p[2] > 0.8))}" fill="${GLOW}" opacity=".4"/></svg>
<div class="ny-world">${PLACES.map((p) => `<svg viewBox="0 0 220 420" width="220" height="420">${markup([...p.back, ...p.main(true)])}</svg>`).join("")}</div>
<canvas class="ny-life"></canvas>
<svg viewBox="0 0 220 420" height="420"><path d="${ground(bankM, 220, 420)}" fill="var(--bank)"/><path d="${edge(bankM, 220)}" fill="none" stroke="color-mix(in srgb, var(--sky) 55%, var(--cream))" stroke-width="1.2" opacity=".5"/></svg>
${PROPS.map((p) => `<div class="ny-prop">${p}</div>`).join("")}
<svg class="ny-tree" viewBox="0 0 220 420" height="420">${banyan}</svg>
<svg viewBox="0 0 220 420" height="420"><path d="M0 341h220v80H0z" fill="var(--bank)"/></svg>
${herd(66, 340, 0.94, 55, 190, 1.2, 0.8, 220, 420)}
<canvas class="ny-bough"></canvas>`;

/** The band behind a phone's title is 390 wide and 96 high, at the right. Its town goes on to the left until the layout of computers begins, also where it is made smaller. */
const LEFT = -870;
/** The bank has the colour of the page. What is behind it ends above 94.2: nothing else is at the edge of the page. */
const rise = (x: number) => 1 / (1 + exp(-(x - 167) / 8)) / (1 + exp((x - 233) / 8));
const bankP = (x: number) => 93 - 5 * rise(x) + 0.8 * sin(x / 26 + 1);
const SHORE_P = 82;
const FAR_P = town(
  Array.from({ length: 95 }, (_, n): House => {
    const i = n - 65;
    const h = 14 + dice(i + 540) ** 2 * 30;
    return [
      r2(i * 13.4 - 4),
      r2(6 + dice(i + 500) * 8),
      r2(h),
      h > 28 ? "notch" : (["", "steps", "loft"] as const)[floor(dice(i + 580) * 3)],
    ];
  }),
  SHORE_P,
  [3.2, 3.8],
  [1.3, 1.7],
);
const TREES_P = trees(-3, 394, SHORE_P + 1, 4.6, 40);
/** The lamps in them, not behind the words. */
const LAMPS_P = TREES_P.lights.filter(([x, , n]) => x > 150 && n > 0.4).map(([x, y, n]): Pane => [x, y, n, 1, 1]);
export const bandMarkup = () => `<canvas class="ny-air"></canvas>
<svg viewBox="0 0 390 96" height="96">${stars([
  [22, 24, 0.9],
  [120, 30, 0.8],
  [372, 34, 1],
  [150, 52, 0.8],
  [318, 26, 0.8],
])}</svg>
<svg viewBox="0 0 390 96" height="96"><path d="${FAR_P.walls}" fill="var(--far)" opacity=".7"/><path d="${FAR_P.draw(FAR_P.panes.filter((p) => p[2] > 0.82))}" fill="${GLOW}" opacity=".4"/><path d="${TREES_P.crowns + trees(LEFT, -3, SHORE_P + 1, 4.6, 140).crowns}" fill="color-mix(in srgb, var(--sky) 50%, black)"/><path d="${FAR_P.draw(LAMPS_P)}" fill="${GLOW}" opacity=".85"/><path d="M${LEFT} ${SHORE_P}H390v12.2H${LEFT}z" fill="${mix(HORIZON, 86, GOLD)}"/></svg>
<svg class="ny-shimmer" viewBox="0 0 390 96" height="96"><path d="M224 86h14M176 88h9M306 86h12M330 89h20M100 87h14M356 86h12M40 87h12M70 84.5h10M128 90h12" stroke="${GLOW}" stroke-width="1" stroke-linecap="round" opacity=".6"/></svg>
<div class="ny-sights">${PLACES.map(({ main, view: [x, y, s, flip = 1] }) => `<svg viewBox="0 0 390 96" width="390" height="96"><g transform="translate(${x} ${y}) scale(${s * flip} ${s})">${markup(main(false))}</g></svg>`).join("")}</div>
<canvas class="ny-life"></canvas>
<svg viewBox="0 0 390 96" height="96"><path d="${ground(bankP, 390, 104, 6, LEFT)}" fill="var(--ground)"/></svg>
${herd(200, 91, 0.55, 201, 37, 0.82, 0.7, 390, 96)}
<canvas class="ny-bough"></canvas>`;
