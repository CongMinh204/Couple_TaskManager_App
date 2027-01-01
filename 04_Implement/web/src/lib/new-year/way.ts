import { abs, max, min, still } from "./tools";

/** The way from one place to the next: in the sidebar the landscape passes by, on a phone it changes half-way. */
export const way = { from: 0, to: 0, start: 0, at: 0, q: 1 };
const ease = (q: number) => q * q * (3 - 2 * q);

/** Where a place is now, in pixels to the right, and how much of it is there. */
export type Stand = [dx: number, part: number];
/** In the sidebar, where a place is 220 wide. */
export const sideAt = (i: number): Stand => {
  const off = i - way.at;
  return [220 * off, abs(off) < 0.999 ? 1 : 0];
};
/** On a phone. */
export const bandAt = (i: number): Stand => {
  const side = way.to > way.from ? 1 : -1;
  const q = ease(way.q);
  if (i === way.to) return way.from === way.to ? [0, 1] : [side * 44 * (1 - q), max(0, 2.2 * q - 1.2)];
  return i === way.from ? [-side * 44 * q, max(0, 1 - 2.2 * q)] : [0, 0];
};
/** The goats set out for a place, or are there at once. */
export function setOut(to: number, atOnce: boolean) {
  Object.assign(way, { from: way.q < 0.5 ? way.from : way.to, to, start: way.at, q: 0 });
  if (atOnce || still) Object.assign(way, { from: to, at: to, q: 1 });
}
export function walk(dt: number) {
  way.q = min(1, way.q + dt / (0.8 + 0.2 * abs(way.to - way.start)));
  way.at = way.start + (way.to - way.start) * ease(way.q);
}
