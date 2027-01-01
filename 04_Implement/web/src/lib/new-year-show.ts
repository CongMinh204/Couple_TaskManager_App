import type * as NewYear from "./new-year";

/**
 * New Year's Eve in Hanoi is a lot of drawing (lib/new-year): only a device that shows its palette fetches it. Everything
 * here does nothing until then, and where it cannot be fetched.
 */
let show: typeof NewYear | undefined;
let coming: Promise<void> | undefined;

const fetchIt = () =>
  (coming ??= import("./new-year").then(
    (module) => void (show = module),
    () => void (coming = undefined),
  ));

/** Runs `begin` with the drawings, at once when they are there already. Gives back how to end what it began. */
export function withNewYear(begin: (show: typeof NewYear) => (() => void) | void): () => void {
  let end: (() => void) | void;
  let over = false;
  if (show) end = begin(show);
  else
    void fetchIt().then(() => {
      if (show && !over) end = begin(show);
    });
  return () => {
    over = true;
    end?.();
  };
}

/** One thing is done: sparks fly from it, if there are fireworks. */
export const cheer = (from: Element | null) => void (from && show?.cheer(from));
/** All is done. */
export const newYearParty = () => show?.party();
