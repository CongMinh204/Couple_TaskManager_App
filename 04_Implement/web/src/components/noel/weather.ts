import type { Dim, Weather } from "@/lib/snow";

/** White snow over a large night. */
export const snowfall = (density: number): Weather => ({ density, size: [0.8, 2.5], crystals: 0.1, crystalSize: [4, 6], speed: 0.9 });

/** From 0 to 1 on the way from `a` to `b`. */
const ramp = (at: number, a: number, b: number) => Math.min(1, Math.max(0, (at - a) / (b - a)));

type Way = [start: number, end: number];
/**
 * How clear the snow is where words are: it gets faint on the way `into` them, and clear again on the way `out`. Places are
 * parts of the whole width or height.
 */
const behind = (faint: number, into: Way, out: Way = [2, 3]) => (at: number) =>
  1 - (1 - faint) * Math.min(ramp(at, ...into), 1 - ramp(at, ...out));

export function acrossWords(...words: Parameters<typeof behind>): Dim {
  const clear = behind(...words);
  return (x, _y, width) => clear(x / width);
}
export function downWords(...words: Parameters<typeof behind>): Dim {
  const clear = behind(...words);
  return (_x, y, _width, height) => clear(y / height);
}
