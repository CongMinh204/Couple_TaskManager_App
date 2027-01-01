import { move } from "@/lib/motion";
import { Bough, LARGE, Petals, SMALL, sprig } from "./blossom";
import { Fireworks, type Setting } from "./fireworks";
import { Life } from "./life";
import { beforeAll, refresh, show, type Player } from "./loop";
import { Midnight } from "./midnight";
import { anyKind, sparksFrom } from "./party";
import { picture, PICTURES } from "./petals";
import { SHORE } from "./scenery";
import { bandMarkup, sideMarkup } from "./scenes";
import { SHOWS } from "./shows";
import { abs, floor, max, min, mood, rand, sheet, sizeOf, still } from "./tools";
import { bandAt, setOut, sideAt, walk, way } from "./way";

/*
 * New Year's Eve in Hanoi, for the palette of that name: fireworks over five sights, one for each tab, two goats with the
 * balloons of the year, and peach blossom. Everything is drawn here, in the colours of the palette. It is a lot, so only
 * the devices that show it fetch it (lib/new-year-show).
 *
 * What stands still is SVG, painted once by the browser; what moves has canvases over it. All lights are added up by the
 * graphics chip (light.ts), which is what makes thousands of sparks cheap.
 */
export { party } from "./party";

/** The flowers are painted one after the other before the first of them is shown. */
let blooms = false;
const fadeIn = (el: Element) => move(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 600 });

// The night over the city -----------------------------------------------------------

/** The drawing of the sidebar is 220 wide, the sidebar 240 (new-year.css). */
const LARGER = 240 / 220;
const HIGH = 420;
/** What stands behind a title is this high, up to the balloons, which begin so far from the right; the longest title needs the rest. */
const TALL = 72;
const WIDE = 213;
const TITLE = 176;

/** The picture of the sidebar, or the one behind the titles of phones: there is only one of each, so that it goes on from tab to tab. */
class Scene implements Player {
  readonly el = document.createElement("div");
  readonly sky: Fireworks;
  readonly life: Life;
  readonly branch: HTMLCanvasElement;
  /** In the sidebar the branch hangs before the words, and only its petals fall behind them. */
  readonly front = sheet(1);
  private bough: Bough;
  /** Where the words of the sidebar end. */
  private words = 0;
  private wait = 0;

  constructor(readonly big: boolean) {
    const { el, front } = this;
    el.className = big ? "ny-side" : "ny-band";
    el.innerHTML = big ? sideMarkup() : bandMarkup();
    const air = this.part("air");
    this.branch = this.part("bough");
    front.className = "ny-front";
    const scale = big ? LARGER : 1;
    this.sky = new Fireworks(air, { ...(big ? this.overSidebar(air) : this.overTitle(air)), scale });
    this.life = new Life(this.part("life"), this.sky, big ? sideAt : bandAt, big, scale);
    this.bough = big
      ? new Bough(this.branch, this.sky, LARGE, {
          scale,
          petals: 7,
          size: [4.2, 6.6],
          reach: 260,
          from: (w) => [rand(60, w), -8],
          low: (h) => h - 74,
          front: { canvas: front, x: 128, y: 0, wide: 92, tall: 152 },
        })
      : new Bough(this.branch, this.sky, SMALL, {
          at: (_, h) => [0, h - 100],
          scale,
          flex: 0.01,
          petals: 4,
          size: [3, 4.4],
          reach: 120,
          from: (_, h) => [rand(210, 330), h - 96],
          low: (h) => h - 4,
        });
    this.sky.play(SHOWS[way.to]);
    this.stand();
    fadeIn(el);
  }
  private part<T extends Element = HTMLCanvasElement>(name: string) {
    return this.el.querySelector<T>(`.ny-${name}`)!;
  }
  private overSidebar(air: Element): Partial<Setting> {
    const high = () => sizeOf(air)[1];
    return {
      spot: (x, rise, size) => {
        // Between the words and the roofs; where that is too low, behind the last words
        const low = high() - HIGH + 190;
        const top = min(this.words + 22, low - 130);
        const s = min(size, (low - top) * 0.5 + 30);
        return [x, max(top + s * 0.7, low + (top - low) * rise), size > 180 ? size : s];
      },
      from: (_, h) => h - HIGH + SHORE - 14,
      horizon: () => [rand(0, 220), high() - HIGH + rand(140, 188)],
      dim: (_, y) => (y < this.words ? 0.3 : min(1, 0.3 + (y - this.words) / 45)),
    };
  }
  private overTitle(air: Element): Partial<Setting> {
    const high = () => sizeOf(air)[1];
    return {
      thick: 0.8,
      rich: 0.95,
      spot: (x, rise, size, kind) => {
        if (kind === "star" || kind === "lotus") return [346, high() - 48, 25];
        // What would open behind a tall roof opens beside it
        const u = 156 + x * 0.74;
        const tall = (way.to === 1 || way.to === 4) && abs(u - 270) < 42;
        return [tall ? u + (u < 262 ? -46 : 66) : u, max(14, high() - 42 - 38 * rise), size * 0.46];
      },
      from: (_, h) => h - 18,
      horizon: () => [rand(150, 390), high() - rand(30, 48)],
      farSize: 0.55,
      // Behind the words, and what is at the other end of the title
      dim: (x, y) => ((x < 172 && y > high() - 54) || (x > 318 && y > high() - 56) ? 0.4 : 1),
    };
  }
  /** Everything takes the place that it has on the way from one sight to the next. */
  stand() {
    const { big } = this;
    const shift = (el: HTMLElement | SVGElement, x: number, part: number) => {
      el.style.transform = `translateX(${x.toFixed(1)}px)`;
      el.style.opacity = `${part}`;
      el.style.visibility = part ? "" : "hidden";
    };
    if (big) {
      shift(this.part<HTMLElement>("world"), -220 * way.at, 1);
      shift(this.part<SVGElement>("far"), -110 * way.at, 1);
      this.el
        .querySelectorAll<HTMLElement>(".ny-prop")
        .forEach((el, i) => shift(el, 260 * (i - way.at), abs(i - way.at) < 1 ? 1 : 0));
      const on = way.at - floor(way.at);
      shift(this.part<SVGElement>("tree"), 240 - 260 * on, min(1, 9 * on, 9 * (1 - on)));
    } else {
      this.el.querySelectorAll<SVGElement>(".ny-sights > svg").forEach((el, i) => shift(el, ...bandAt(i)));
      this.part("life").style.opacity = `${max(bandAt(way.to)[1], bandAt(way.from)[1])}`;
    }
    this.el.classList.toggle("ny-go", way.q < 0.86);
  }
  setOut() {
    this.el.dataset.place = `${way.to}`;
    this.el.style.setProperty("--lean", way.to > way.at ? "-6deg" : "6deg");
    this.sky.play(SHOWS[way.to]);
    this.stand();
  }
  /** How much room the page gives it. Where a title has a low band, as on phones without a notch, or a narrow one, the whole picture gets smaller. */
  measure() {
    const { el, big } = this;
    const host = el.parentElement;
    if (big) this.words = (parseFloat(getComputedStyle(el).getPropertyValue("--words")) || 0) / LARGER;
    else if (host)
      el.style.setProperty("--low", `${max(0.7, min(1, host.clientHeight / TALL, (host.clientWidth - TITLE) / WIDE))}`);
  }
  tick(dt: number, t: number) {
    if ((this.wait -= dt) < 0) {
      this.measure();
      this.wait = 0.5;
    }
    this.sky.tick(dt, t);
    this.life.tick(t);
    if (blooms) this.bough.tick(dt, t);
  }
  pose() {
    const { sky } = this;
    this.measure();
    sky.pose(
      mood.fireworks
        ? SHOWS[way.to].still.map(([x, rise, size, kind, tint]) => [...sky.setting.spot(x, rise, size, kind), kind, tint])
        : [],
    );
    this.life.tick(2.4);
    if (blooms) this.bough.tick(0, 0);
  }
}
const scenes: Partial<Record<"side" | "band", Scene>> = {};
const all = () => Object.values(scenes);

function sceneOf(name: "side" | "band") {
  let scene = scenes[name];
  if (!scene) {
    scene = scenes[name] = new Scene(name === "side");
    show(scene.el, scene);
  }
  return scene;
}
/** Puts an element into another one. Gives back how it gets out, if it still is there. */
function put(el: Element, host: Element) {
  host.append(el);
  return () => {
    if (el.parentElement === host) el.remove();
  };
}
/** The picture behind the sidebar, whose words end at its `--words`; the branch goes into `front`. */
export function side(host: Element, front: Element) {
  const scene = sceneOf("side");
  const out = [put(scene.el, host), put(scene.front, front)];
  return () => out.forEach((f) => f());
}
/** The picture behind the title of a phone's tab. */
export function band(host: Element) {
  const scene = sceneOf("band");
  const out = put(scene.el, host);
  scene.measure();
  return out;
}

let stands = false;
/** The goats go to the place of a tab, its number in `PLACES`. The first time they are already there. */
export function go(to: number) {
  if (stands && to === way.to) return;
  setOut(to, !stands);
  stands = true;
  all().forEach((s) => s.setOut());
  refresh();
}
beforeAll((dt) => {
  if (way.q === 1) return;
  walk(dt);
  all().forEach((s) => s.stand());
});

// What else there is ------------------------------------------------------------------

/** Petals that sink behind a page, on a canvas. */
export function petals(canvas: HTMLCanvasElement) {
  const falling = new Petals(canvas);
  return show(canvas, {
    tick: (dt, t) => blooms && falling.tick(dt, t),
    pose: () => blooms && falling.tick(0, 0),
  });
}
/** The last minutes of the year in the ring of a timer. */
export function midnight(host: HTMLElement) {
  const picture = new Midnight(host);
  const stop = show(host, picture);
  return {
    tell: (gone: number, left: number) => picture.tell(gone, left),
    end() {
      stop();
      host.replaceChildren();
    },
  };
}
/** What Settings and the tasks of today say. */
export function set(next: typeof mood) {
  Object.assign(mood, next);
  refresh();
}
/** One thing is done: sparks fly from it, and a rocket goes up over the city. */
export function cheer(from: Element) {
  if (still || !mood.fireworks) return;
  for (const { sky } of all()) {
    const kind = anyKind();
    sky.launch(...sky.setting.spot(rand(60, 165), 0.72, 70, kind), kind);
  }
  sparksFrom(from);
}

/** A little at a time, while nothing else is to be done: the flowers, and then what the other places need. */
const later = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 250 }) : setTimeout(f, 30));
const work = [
  ...PICTURES.map((what) => () => void picture(what)),
  () => {
    blooms = true;
    document.documentElement.style.setProperty("--sprig", `url(${sprig()})`);
    all().forEach((s) => [s.branch, s.front].forEach(fadeIn));
    refresh();
  },
  ...SHOWS.map((_, i) => () => all().forEach((s) => s.life.prepare(i))),
];
later(function next() {
  work.shift()?.();
  if (work.length) later(next);
});
