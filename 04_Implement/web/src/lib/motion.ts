/** Movement that CSS alone cannot make. Nothing moves for people who asked their device for less of it. */
export const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Curve = "ease" | "spring";
let curves: Record<Curve, string> | undefined;

/** The curves of `globals.css`: one settles, the other goes a little too far and comes back. */
function curveOf(name: Curve): string {
  if (!curves) {
    const root = getComputedStyle(document.documentElement);
    const [ease, spring] = ["--ease", "--spring"].map((token) => root.getPropertyValue(token).trim());
    const known = CSS.supports("transition-timing-function", "linear(0, 1)");
    curves = { ease, spring: known ? spring : "cubic-bezier(0.3, 1.5, 0.5, 1)" };
  }
  return curves[name];
}

/** Plays the frames on an element. While it waits for its `delay` it already looks as in the first one. */
export function move(
  el: Element | null | undefined,
  frames: Keyframe[],
  { curve = "ease", ...timing }: KeyframeAnimationOptions & { curve?: Curve },
): Animation | undefined {
  if (!el || isStill()) return undefined;
  return el.animate(frames, { easing: curveOf(curve), fill: "backwards", ...timing });
}

/** Where an element is within its parent. */
export interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const placeOf = (el: HTMLElement): Place => ({
  x: el.offsetLeft,
  y: el.offsetTop,
  width: el.offsetWidth,
  height: el.offsetHeight,
});

/** An element that was taken off the page fades at its old place in `parent`, and takes no room there. */
export function leave(el: HTMLElement, parent: HTMLElement, { x, y, width, height }: Place, to: string, duration = 220) {
  if (isStill()) return;
  el.inert = true;
  el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;max-height:none;margin:0`;
  parent.append(el);
  const goodbye = el.animate([{ opacity: 1 }, { opacity: 0, transform: to }], { duration, easing: "ease-in", fill: "forwards" });
  goodbye.onfinish = () => el.remove();
}

const PAPER = ["--accent", "--accent-2", "--ink"];
const EMBERS = ["--spark", "--accent"];

/** Bits of paper that fly to all sides of an element, or embers that rise from it, about `far` pixels. */
export function burst(el: Element | null | undefined, kind: "paper" | "embers", far: number, delay = 0) {
  if (!el || isStill()) return;
  const at = el.getBoundingClientRect();
  const embers = kind === "embers";
  const colors = embers ? EMBERS : PAPER;
  for (let k = 0; k < (embers ? 10 : 26); k++) {
    const size = embers ? 3 + 4 * Math.random() : 4 + 6 * Math.random();
    const flat = !embers && k % 3 > 0;
    const angle = embers ? -Math.PI / 2 + 2 * (Math.random() - 0.5) : 2 * Math.PI * Math.random();
    const way = far * (0.45 + 0.75 * Math.random());
    const [x, y] = [Math.cos(angle) * way, Math.sin(angle) * way];
    const turn = 500 * (Math.random() - 0.5);
    const bit = document.createElement("i");
    bit.style.cssText =
      `position:fixed;z-index:50;pointer-events:none;left:${at.x + at.width / 2}px;top:${at.y + at.height * (embers ? 0.3 : 0.5)}px;` +
      `width:${size}px;height:${flat ? size / 2 : size}px;border-radius:${flat ? 1 : 9}px;background:var(${colors[k % colors.length]})`;
    document.body.append(bit);
    bit.animate(
      [
        { transform: "scale(0)" },
        { transform: `translate(${0.8 * x}px, ${0.9 * y}px) rotate(${turn}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${x}px, ${y + (embers ? -8 : 0.6 * far)}px) rotate(${2 * turn}deg) scale(0.5)`, opacity: 0 },
      ],
      { duration: 850 + 550 * Math.random(), delay, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)", fill: "backwards" },
    ).onfinish = () => bit.remove();
  }
}
