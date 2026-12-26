import { DEFAULT_PALETTE, SHOWN_PALETTES, shownPalette, type Palette } from "@/constants/palettes";
import { isStill } from "./motion";

const KEY = "cuppo-palette";

/** On its way to the screen. */
let coming: Palette | undefined;

/** Its colours pass into the new ones, where the browser can or with a transition of each. */
function show(palette: Palette) {
  const root = document.documentElement;
  if (palette === (coming ?? root.dataset.palette)) return;
  if (!root.dataset.palette || isStill()) {
    root.dataset.palette = palette;
    return;
  }
  coming = palette;
  const change = () => {
    if (coming) root.dataset.palette = coming;
    coming = undefined;
  };
  if (document.startViewTransition) return void document.startViewTransition(change);
  root.classList.add("fading");
  change();
  setTimeout(() => root.classList.remove("fading"), 420);
}

/** Applies a palette to <html> and remembers it on this device (no flash on next load). */
export function applyPalette(saved: Palette) {
  const palette = shownPalette(saved);
  show(palette);
  try {
    localStorage.setItem(KEY, palette);
  } catch {
    // Storage can be unavailable (private mode); the server value is applied anyway.
  }
}

export function forgetPalette() {
  coming = undefined;
  try {
    localStorage.removeItem(KEY);
  } catch {}
  document.documentElement.dataset.palette = DEFAULT_PALETTE;
}

/** The palette that this device had last. */
export function savedPalette(): Palette {
  try {
    return shownPalette(localStorage.getItem(KEY) as Palette);
  } catch {
    return DEFAULT_PALETTE;
  }
}

/** Inline script run before the first paint (see layout.tsx). */
export const PALETTE_BOOT_SCRIPT = `try{var p=localStorage.getItem(${JSON.stringify(KEY)});if(${JSON.stringify(SHOWN_PALETTES)}.includes(p))document.documentElement.dataset.palette=p}catch(e){}`;
