/** The three fixed colour palettes (SRS 4.1.1, BR-38). Values mirror globals.css. */
export const PALETTES = {
  olive: { label: "Ô liu", colors: ["#F86718", "#AEBD02", "#F1EAD7", "#6F3C06"] },
  jungle: { label: "Rừng xanh", colors: ["#04550F", "#B7C83E", "#E3BD28", "#FFEEE9"] },
  diner: { label: "Quán ăn", colors: ["#B8171F", "#F9BD04", "#032D65", "#FDFDFF"] },
} as const;

export type Palette = keyof typeof PALETTES;

export const DEFAULT_PALETTE: Palette = "olive";

export function isPalette(value: unknown): value is Palette {
  return typeof value === "string" && value in PALETTES;
}
