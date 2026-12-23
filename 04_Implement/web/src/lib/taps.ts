/** What browsers take for a tap that may start a sound, on every kind of device. */
const TAPS = ["touchend", "click", "keydown"];

/** Calls `fn` in every tap or key press on the page, until the returned function is called. */
export function onEveryTap(fn: () => void): () => void {
  for (const type of TAPS) document.addEventListener(type, fn, true);
  return () => {
    for (const type of TAPS) document.removeEventListener(type, fn, true);
  };
}
