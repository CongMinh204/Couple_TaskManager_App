/** Movement that CSS alone cannot make. Nothing moves for people who asked their device for less of it. */
export const isStill = () => typeof matchMedia !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The one curve, that of `globals.css`. */
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Plays the frames on an element. While it waits for its `delay` it already looks as in the first one. */
export function move(
  el: Element | null | undefined,
  frames: Keyframe[],
  timing: KeyframeAnimationOptions,
): Animation | undefined {
  if (!el || isStill()) return undefined;
  return el.animate(frames, { easing: EASE, fill: "backwards", ...timing });
}

/** What comes after an element in the same box glides to its new place, `by` pixels away from where it was. */
export function glideAfter(el: Element, by: number, duration = 300) {
  for (let next = el.nextElementSibling; next; next = next.nextElementSibling)
    move(next, [{ transform: `translateY(${by}px)` }, { transform: "none" }], { duration });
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
export function leave(el: HTMLElement, parent: HTMLElement, { x, y, width, height }: Place, to: string, duration = 200) {
  if (isStill()) return;
  el.inert = true;
  el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;max-height:none;margin:0`;
  parent.append(el);
  const goodbye = el.animate([{ opacity: 1 }, { opacity: 0, transform: to }], { duration, easing: EASE, fill: "forwards" });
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
      { duration: 850 + 550 * Math.random(), delay, easing: EASE, fill: "backwards" },
    ).onfinish = () => bit.remove();
  }
}

/** How a dialog comes and goes: a sheet from below on phones, a window that settles on computers. */
export type Appear = "sheet" | "window";

/** The frame of a dialog that is not there yet, or that is gone. */
const GONE: Record<Appear, Keyframe> = {
  sheet: { transform: "translateY(105%)", opacity: 1 },
  window: { transform: "translateY(10px) scale(0.98)", opacity: 0 },
};
const HERE: Keyframe = { transform: "none", opacity: 1 };

/** Plays a dialog in, right after it was opened. */
export function arrive(dialog: HTMLElement, appear: Appear) {
  dialog.dataset.appear = appear;
  move(dialog, [GONE[appear], HERE], { duration: appear === "sheet" ? 420 : 300 });
}

/** Plays a dialog out and leaves it unseen. */
function depart(dialog: HTMLElement): Animation | undefined {
  const appear = (dialog.dataset.appear ??= "window") as Appear;
  return move(dialog, [HERE, GONE[appear]], { duration: appear === "sheet" ? 300 : 180, fill: "forwards" });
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
  shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: EASE, fill: "forwards" }).onfinish = () => shade.remove();
  const end = () => dialog.remove();
  const going = depart(dialog);
  if (going) going.finished.then(end, end);
  else end();
}

/** The card of a menu or a picker comes from the side of its button. */
export function growFrom(card: HTMLElement, button: Element) {
  const from = button.getBoundingClientRect();
  const to = card.getBoundingClientRect();
  card.style.transformOrigin = `${from.x + from.width / 2 - to.x}px ${from.y + from.height / 2 - to.y}px`;
  move(card, [{ opacity: 0, transform: "scale(0.97)" }, HERE], { duration: 200 });
}

/** And goes back into it. */
export function shrink(card: HTMLElement) {
  const end = () => card.remove();
  const going = move(card, [{ opacity: 1 }, { opacity: 0, transform: "scale(0.97)" }], { duration: 140, fill: "forwards" });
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
    move(next, [{ opacity: 0, transform: "translateY(10px)" }, HERE], { duration: 300 });
    return;
  }
  const deeper = Number(next.dataset.pane) > Number(old.dataset.pane);
  // The old one stays where the new one is, for the time of the way. The one that is deeper is on top. Out of the
  // row first: the new one is measured with the whole of it.
  old.style.position = "absolute";
  old.style.cssText = `position:absolute;top:${next.offsetTop}px;left:${next.offsetLeft}px;width:${next.offsetWidth}px;height:${next.offsetHeight}px`;
  (deeper ? next : old).style.zIndex = "1";
  const under = { transform: "translateX(-26%)", opacity: 0.35 };
  const off = { transform: "translateX(100%)", opacity: 1 };
  const way = { duration: 420 };
  const settled = () => (next.style.zIndex = "");
  move(next, [deeper ? off : under, HERE], way)?.finished.then(settled, settled);
  const end = () => old.remove();
  const going = move(old, [HERE, deeper ? under : off], { ...way, fill: "forwards" });
  if (going) going.finished.then(end, end);
  else end();
}
