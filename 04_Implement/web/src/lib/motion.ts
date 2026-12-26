/** Movement that CSS alone cannot make. Nothing moves for people who asked their device for less of it. */
export const isStill = () => typeof matchMedia !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches;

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

/** A long soft arrival, one that goes a little too far and back, and a way off that picks up speed. */
const SETTLE = "cubic-bezier(0.32, 0.72, 0, 1)";
const POP = "cubic-bezier(0.2, 0.9, 0.25, 1.12)";
const OFF = "cubic-bezier(0.4, 0, 0.8, 0.4)";

/** Where the control pressed last is: what opens next comes out of it. */
let pressed: { x: number; y: number; at: number } | undefined;
if (typeof document !== "undefined")
  document.addEventListener(
    "click",
    (e) => {
      const el = (e.target as Element).closest?.("button, a");
      if (!el) return;
      const r = el.getBoundingClientRect();
      pressed = { x: r.x + r.width / 2, y: r.y + r.height / 2, at: Date.now() };
    },
    true,
  );

/** How a dialog comes and goes: a sheet from below, a window that settles, a card out of the control pressed. */
export type Appear = "sheet" | "window" | "grow";

/** The frame of a dialog that is not there yet, or that is gone. */
function gone(dialog: HTMLElement): { transform: string; opacity?: number } {
  const appear = dialog.dataset.appear as Appear;
  if (appear === "sheet") return { transform: "translateY(105%)" };
  if (appear === "window") return { transform: "translateY(14px) scale(0.95)", opacity: 0 };
  return { transform: `${dialog.dataset.from} scale(0.25)`, opacity: 0 };
}

/** Plays a dialog in, right after it was opened. */
export function arrive(dialog: HTMLElement, appear: Appear) {
  if (appear === "grow") {
    // Without a press just before, as from an address, it settles like a window.
    if (pressed && Date.now() - pressed.at < 1000) {
      const r = dialog.getBoundingClientRect();
      dialog.dataset.from = `translate(${pressed.x - r.x - r.width / 2}px, ${pressed.y - r.y - r.height / 2}px)`;
    } else appear = "window";
  }
  dialog.dataset.appear = appear;
  const { transform } = gone(dialog);
  if (appear !== "sheet") move(dialog, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
  move(dialog, [{ transform }, { transform: "none" }], { duration: 420, easing: appear === "grow" ? POP : SETTLE });
}

/** Plays a dialog out and leaves it unseen. */
function depart(dialog: HTMLElement): Animation | undefined {
  dialog.dataset.appear ??= "window";
  const to = gone(dialog);
  const away = { fill: "forwards" } as const;
  if (dialog.dataset.appear === "window")
    return move(dialog, [{ transform: "none", opacity: 1 }, to], { duration: 160, easing: "ease-in", ...away });
  if (dialog.dataset.appear === "grow") move(dialog, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, ...away });
  return move(dialog, [{ transform: "none" }, { transform: to.transform }], { duration: 260, easing: OFF, ...away });
}

/** Closes a dialog after its way out. */
export function shut(dialog: HTMLDialogElement | null | undefined) {
  if (!dialog?.open || dialog.dataset.leaving !== undefined) return;
  const going = depart(dialog);
  if (!going) return dialog.close();
  // The shade goes meanwhile (globals.css).
  dialog.dataset.leaving = "";
  const done = () => {
    dialog.close();
    delete dialog.dataset.leaving;
    for (const animation of dialog.getAnimations()) animation.cancel();
  };
  going.finished.then(done, done);
}

/** A dialog that was taken off the page while it was open goes out, with its shade. */
export function closeAway(dialog: HTMLElement) {
  for (const inner of dialog.querySelectorAll("dialog")) inner.remove();
  // No longer a modal one: it is put over the page by hand.
  dialog.removeAttribute("open");
  dialog.style.display = "block";
  dialog.style.zIndex = "60";
  const shade = document.createElement("div");
  shade.style.cssText =
    "position:fixed;inset:0;z-index:59;pointer-events:none;background:color-mix(in srgb,var(--shade) 38%,transparent)";
  dialog.before(shade);
  shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }).onfinish = () => shade.remove();
  const end = () => dialog.remove();
  const going = depart(dialog);
  if (going) going.finished.then(end, end);
  else end();
}

/** The card of a menu or a picker grows out of its button. */
export function growFrom(card: HTMLElement, button: Element) {
  const from = button.getBoundingClientRect();
  const to = card.getBoundingClientRect();
  card.style.transformOrigin = `${from.x + from.width / 2 - to.x}px ${from.y + from.height / 2 - to.y}px`;
  move(card, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
  move(card, [{ transform: "scale(0.86)" }, { transform: "none" }], { duration: 260, easing: POP });
}

/** And goes back into it. */
export function shrink(card: HTMLElement) {
  const end = () => card.remove();
  const going = move(card, [{ opacity: 1 }, { opacity: 0, transform: "scale(0.86)" }], { duration: 160, easing: "ease-in", fill: "forwards" });
  if (going) going.finished.then(end, end);
  else end();
}

/**
 * A section of Settings takes the place of another, marked with `data-pane` and how deep it is: on phones they
 * slide past each other, on computers the new one settles in.
 */
export function changePane(old: HTMLElement, parent: Element) {
  const next = parent.querySelector<HTMLElement>(":scope > [data-pane]:not([inert])");
  if (!next || matchMedia("(min-width: 880px)").matches) {
    old.remove();
    move(next, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: SETTLE });
    return;
  }
  const deeper = Number(next.dataset.pane) > Number(old.dataset.pane);
  // The old one stays where the new one is, for the time of the way. The one that is deeper is on top. Out of the
  // row first: the new one is measured with the whole of it.
  old.style.position = "absolute";
  old.style.cssText = `position:absolute;top:${next.offsetTop}px;left:${next.offsetLeft}px;width:${next.offsetWidth}px;height:${next.offsetHeight}px`;
  (deeper ? next : old).style.zIndex = "1";
  const here = { transform: "none", opacity: 1 };
  const under = { transform: "translateX(-26%)", opacity: 0.35 };
  const off = { transform: "translateX(100%)", opacity: 1 };
  const way = { duration: 420, easing: SETTLE };
  const settled = () => (next.style.zIndex = "");
  move(next, [deeper ? off : under, here], way)?.finished.then(settled, settled);
  const end = () => old.remove();
  const going = move(old, [here, deeper ? under : off], { ...way, fill: "forwards" });
  if (going) going.finished.then(end, end);
  else end();
}
