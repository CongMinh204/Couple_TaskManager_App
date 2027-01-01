import { effort } from "./fireworks";
import { min, still } from "./tools";

/** A picture that is painted again and again while it is in the window. */
export interface Player {
  tick(dt: number, t: number): void;
  /** Where less motion is asked for: it is painted once, and again when something about it changes. */
  pose(): void;
}
const players = new Map<Element, Player>();
const seen = new Set<Player>();
/** Is done before the next pictures. */
const before: ((dt: number) => void)[] = [];
export const beforeAll = (f: (dt: number) => void) => before.push(f);

let running = false;
let last = 0;
/** The least time between two pictures, in ms: about 60 a second are enough, also on a screen that shows 120. */
const ALL = 12;
const HALF = 28;
let least = ALL;
/** What a picture costs lately, and how long after the one before it comes, in ms. */
let cost = 0;
let gaps = 0;
const judge = (to: number) => {
  least = to;
  cost = 0;
  gaps = to === ALL ? 17 : 33;
};
judge(ALL);
/** When a device that has half of them may try all again, which it does less and less often. */
let tryAt = 0;
let rest = 20_000;
function loop(now: number) {
  if (!seen.size) return void (running = false);
  requestAnimationFrame(loop);
  const gap = now - last;
  if (gap < least) return;
  last = now;
  const dt = min(0.05, gap / 1000);
  const began = performance.now();
  for (const f of before) f(dt);
  for (const player of seen) player.tick(dt, now / 1000);
  if (gap > 200) return;
  cost += (performance.now() - began - cost) * 0.02;
  gaps += (gap - gaps) * 0.02;
  // For a weak device 30 even pictures are better than 45 uneven ones, and there is time left for what is pressed
  if (least === ALL && (cost > 9 || gaps > 22)) {
    judge(HALF);
    tryAt = now + rest;
    rest *= 3;
  } else if (least === HALF && gaps > 42 && effort.rich > 0.45) {
    // Still too much: fewer stars in each shell
    effort.rich -= 0.12;
    gaps = 33;
  } else if (least === HALF && now > tryAt) judge(ALL);
}

const eye = new IntersectionObserver((list) => {
  for (const { target, isIntersecting } of list) {
    const player = players.get(target);
    if (!player) continue;
    if (!isIntersecting) seen.delete(player);
    else {
      seen.add(player);
      if (still) player.pose();
      else if (!running) {
        running = true;
        requestAnimationFrame(loop);
      }
    }
  }
});
const sizes = new ResizeObserver((list) => {
  for (const { target } of list) {
    const player = players.get(target);
    if (player && seen.has(player)) player.pose();
  }
});

/** Shows a picture from now on. Gives back how it ends. */
export function show(el: Element, player: Player) {
  players.set(el, player);
  eye.observe(el);
  if (still) sizes.observe(el);
  return () => {
    eye.unobserve(el);
    sizes.unobserve(el);
    players.delete(el);
    seen.delete(player);
  };
}
/** Something has changed for all of them. */
export function refresh() {
  if (still) for (const player of seen) player.pose();
}
// A graphics chip that starts anew has forgotten all canvases, also those that are painted only once
let again = 0;
document.addEventListener(
  "contextrestored",
  () => {
    clearTimeout(again);
    again = window.setTimeout(refresh, 100);
  },
  true,
);
