import { area, box, CREAM, FLAME, GOLD, GREEN, HORIZON, LIT, markup, NIGHT, put, trace, up, WARM, DIM } from "./drawing";
import { Fireworks } from "./fireworks";
import { GLOW, stars, town, trees, type Pane } from "./scenery";
import { clockTower, dialHands, moonGate, redBridge, turtleTower } from "./sights";
import { any, mix, rand, round } from "./tools";

// In the ring of a timer: the last minutes of the year by the lake. Its lamps go on one by one, and its clock goes to twelve.

/** The drawing has a square of this side. The words of the ring go down to 185 and are 160 wide: below is the lake, beside them the clock. */
const SIDE = 232;
const LINE = 206;
const CLOCK = "translate(179 189) scale(.6)";

function drawing() {
  const back = town(
    [
      [34, 12, 40, "notch"],
      [54, 8, 27],
      [136, 10, 36, "steps"],
      [207, 9, 40],
    ],
    LINE,
    [3.6, 4.6],
    [1.5, 2.1],
  );
  const front = town(
    [
      [22, 10, 17, "roof"],
      [32, 8, 20, "loft"],
      [40, 10, 16, "roof"],
      [50, 8, 19],
      [58, 10, 14, "roof"],
      [68, 8, 16],
      [76, 10, 12, "roof"],
      [86, 8, 15],
      [94, 10, 12, "roof"],
      [104, 8, 15],
      [112, 10, 12, "roof"],
      [122, 8, 16],
      [130, 10, 13, "roof"],
      [140, 8, 17],
      [148, 10, 13, "roof"],
    ],
    LINE,
    [3.5, 4.6],
    [1.7, 2.3],
  );
  const leaves = trees(18, 216, LINE + 1, 4.6, 80);
  const office = [
    area(box(160, 224, LINE, 190), up(LINE, 188, WARM, DIM)),
    area(Array.from({ length: 12 }, (_, i) => box(163 + i * 5, 166 + i * 5, 199, 194)).join(""), FLAME, { o: 0.85 }),
    trace("M159 189.6H225", LIT, 1.6),
    put(179, 189, 0.6, clockTower()),
  ];
  const lake = [
    area(box(0, SIDE, 234, LINE), up(LINE, 234, mix(HORIZON, 86, GOLD), mix(NIGHT, 78, "black"))),
    ...redBridge(40, 86, 212.5, 3, 4.4, 7, 4.5, 0.55),
    area("M80 215C85 212.5 98 212.5 103 215z", GREEN),
    put(91, 213, 0.5, moonGate()),
    area("M98 223C106 219.5 146 219.5 154 223 146 225 106 225 98 223z", mix(GOLD, 40, NIGHT)),
    put(126, 221.5, 0.285, turtleTower()),
  ];
  const frame = (html: string, more = "") => `<svg viewBox="0 0 ${SIDE} ${SIDE}"${more}>${html}</svg>`;
  return {
    html: `<canvas></canvas>
${frame(
  stars([
    [60, 40, 1.1],
    [92, 24, 0.9],
    [150, 30, 1.2],
    [188, 72, 0.9],
    [34, 92, 1],
    [204, 112, 1],
    [46, 66, 0.8],
  ]),
)}
${frame(`<path d="${back.walls}" fill="var(--far)"/><path d="${front.walls}" fill="var(--near)"/><path d="${front.draw(front.panes)}" fill="${CREAM}" opacity=".1"/>${markup(office)}<path d="${leaves.crowns}" fill="color-mix(in srgb, var(--sky) 44%, black)"/>${markup(lake)}`)}
${frame(`<path fill="${GLOW}" opacity=".92"/>`)}
${frame(`<path d="M58 219h9M150 216h14M160 211h12M66 224h10M112 228h16M96 226h8M140 228h8" stroke="${GLOW}" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>`, ' class="ny-shimmer"')}
${frame(`<g transform="${CLOCK}">${dialHands()}</g>`)}`,
    /** All windows and lamps, in the order in which they go on. */
    lights: [...front.panes, ...leaves.lights.map(([x, y, n]): Pane => [x, y, n, 1.3, 1.3])].sort((a, b) => a[2] - b[2]),
    draw: front.draw,
  };
}
let drawn: ReturnType<typeof drawing> | undefined;

const SPOTS = [
  [56, 50],
  [96, 34],
  [140, 34],
  [178, 58],
  [46, 88],
  [188, 96],
] as const;

/** The picture in `host`, a round element. */
export class Midnight {
  readonly sky: Fireworks;
  private lights: SVGPathElement;
  /** Of both dials. */
  private hands: Element[][];
  private lit = -1;

  constructor(private host: HTMLElement) {
    drawn ??= drawing();
    host.innerHTML = drawn.html;
    const canvas = host.querySelector("canvas")!;
    this.lights = host.querySelectorAll("svg")[2].querySelector("path")!;
    this.hands = ["hour", "minute", "second"].map((name) => [...host.querySelectorAll(`[data-${name}]`)]);
    /** How large the picture is shown. */
    const unit = () => canvas.clientWidth / SIDE;
    this.sky = new Fireworks(canvas, {
      rich: 0.85,
      thick: 0.85,
      kinds: ["ball", "peony", "willow", "ball", "crackle", "strobe"],
      place: () => {
        const u = unit();
        const [x, y] = any(SPOTS);
        return [(x + rand(-8, 8)) * u, (y + rand(-6, 6)) * u, rand(26, 44) * u];
      },
      from: () => 196 * unit(),
      horizon: () => [rand(24, 208) * unit(), rand(140, 176) * unit()],
      farSize: 0.7,
      // Behind the time and the song
      dim: (x, y) => {
        const u = this.sky.w / SIDE;
        return x > 46 * u && x < 186 * u && y > 62 * u && y < 178 * u ? 0.24 : 1;
      },
    });
  }
  /** `gone`: the part of the session that is over. `left`: how long it still takes, in ms, as the clock has to midnight. */
  tell(gone: number, left: number) {
    const { lights, draw } = drawn!;
    const lit = round(lights.length * (0.06 + 0.94 * gone));
    if (lit !== this.lit) this.lights.setAttribute("d", draw(lights.slice(0, lit)));
    this.lit = lit;
    const seconds = 12 * 3600 - Math.ceil(left / 1000);
    [seconds / 120, seconds / 10, seconds * 6].forEach((turn, i) =>
      this.hands[i].forEach((hand) => hand.setAttribute("transform", `rotate(${(turn % 360).toFixed(1)})`)),
    );
  }
  tick(dt: number, t: number) {
    this.sky.tick(dt, t);
  }
  /** Without motion. */
  pose() {
    const u = this.host.clientWidth / SIDE;
    this.sky.pose([
      [60 * u, 50 * u, 30 * u, "ball", 0],
      [156 * u, 40 * u, 30 * u, "peony", 1],
    ]);
  }
}
