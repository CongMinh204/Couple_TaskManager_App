import { DEFAULT_PALETTE, SHOWN_PALETTES, shownPalette, type Palette } from "@/constants/palettes";

const KEY = "cuppo-palette";

/** Applies a palette to <html> and remembers it on this device (no flash on next load). */
export function applyPalette(saved: Palette) {
  const palette = shownPalette(saved);
  document.documentElement.dataset.palette = palette;
  try {
    localStorage.setItem(KEY, palette);
  } catch {
    // Storage can be unavailable (private mode); the server value is applied anyway.
  }
}

export function forgetPalette() {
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
