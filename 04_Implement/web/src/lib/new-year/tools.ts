import { isStill } from "@/lib/motion";

/** What all parts of New Year's Eve share: numbers, colours, and how large things are. */
export const { sin, cos, abs, PI, min, max, round, floor, ceil, sqrt, exp, random, hypot, atan2 } = Math;
export type Point = [x: number, y: number];
export type Rgb = [r: number, g: number, b: number];

export const rand = (a: number, b: number) => a + random() * (b - a);
export const any = <T>(list: readonly T[]): T => list[floor(random() * list.length)];
/** Always the same number from 0 to 1 for the same `n`: what is drawn with it looks alike each time. */
export const dice = (n: number) => {
  const v = sin(n * 127.1 + 3.7) * 43758.5453;
  return v - floor(v);
};
export const r2 = (v: number) => +v.toFixed(2);

/** What the day and the settings say: whether there are fireworks, and how much of today's tasks is done. */
export const mood = { fireworks: false, share: 0 };
/** Less motion is asked for: everything stands still, as on a picture. */
export const still = isStill();

const sizes = new WeakMap<Element, Point>();
const watch = new ResizeObserver((list) => list.forEach(({ target: el }) => sizes.set(el, [el.clientWidth, el.clientHeight])));
/** How large something is on the page. To ask the page again and again costs time, so it tells when that changes. */
export function sizeOf(el: Element): Point {
  let size = still ? undefined : sizes.get(el);
  if (!size) {
    size = [el.clientWidth, el.clientHeight];
    sizes.set(el, size);
    if (!still) watch.observe(el);
  }
  return size;
}

export function sheet(w: number, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
/** The pen of a new sheet for a picture that is painted only once: kept in the memory of the page, as a graphics chip that starts anew forgets its own. */
export const lasting = (w: number, h = w) => sheet(w, h).getContext("2d", { willReadFrequently: true })!;
/** How many pixels of a canvas are one of its steps, when the page shows it `scale` times as large: more than `most` cannot be seen. */
export const sharp = (scale: number, most = 2) => min(most, max(1, devicePixelRatio * scale));

// The colours are those of the palette, also while another one is on the page.
const probe = document.createElement("i");
probe.hidden = true;
probe.dataset.palette = "newyear";
document.body.append(probe);
const drop = sheet(1).getContext("2d", { willReadFrequently: true })!;
/** What a colour of the style sheet is in red, green and blue. */
export function rgb(css: string): Rgb {
  probe.style.color = css;
  drop.clearRect(0, 0, 1, 1);
  drop.fillStyle = getComputedStyle(probe).color;
  drop.fillRect(0, 0, 1, 1);
  const [r, g, b] = drop.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}
const tones = new Map<string, string>();
/** The same for a canvas, which knows nothing of the style sheet. */
export function tone(css: string): string {
  let known = tones.get(css);
  if (!known) {
    known = `rgb(${rgb(css).join()})`;
    tones.set(css, known);
  }
  return known;
}
export const mix = (a: string, part: number, b: string) => `color-mix(in srgb, ${a} ${part}%, ${b})`;
