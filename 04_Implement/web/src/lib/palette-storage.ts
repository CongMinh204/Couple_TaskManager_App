import { DEFAULT_PALETTE, isPalette, type Palette } from "@/constants/palettes";

const KEY = "cuppo-palette";

/** Applies a palette to <html> and remembers it on this device (no flash on next load). */
export function applyPalette(palette: Palette) {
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

/** Inline script run before the first paint (see layout.tsx). */
export const PALETTE_BOOT_SCRIPT = `try{var p=localStorage.getItem(${JSON.stringify(KEY)});if(p==="olive"||p==="jungle"||p==="diner")document.documentElement.dataset.palette=p}catch(e){}`;

export { isPalette };
