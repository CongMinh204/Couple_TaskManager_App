interface Look {
  label: string;
  colors: readonly [string, string, string, string];
  /**
   * The bar of the browser or the phone over the page takes the colour of its top edge: on the five tabs, where the
   * Christmas palettes have the night sky, and on the other screens.
   */
  bar: readonly [tabs: string, others: string];
  hidden?: true;
}

/**
 * The fixed colour palettes (SRS 4.1.1, BR-38). Values mirror globals.css. The `hidden` ones cannot be chosen for now:
 * whoever has one saved sees the default, and gets their own back once it is shown again.
 */
export const PALETTES = {
  snowy: { label: "Đêm tuyết", colors: ["#12392D", "#C8202F", "#EDB740", "#F8F4EC"], bar: ["#103228", "#F8F4EC"] },
  knit: { label: "Áo len", colors: ["#5E1524", "#2F6F55", "#E9A93C", "#FBF1E4"], bar: ["#5E1524", "#FBF1E4"] },
  yule: { label: "Đêm Noel", colors: ["#12302A", "#EDB740", "#E05C62", "#F6ECD8"], bar: ["#0B1F1A", "#0B1F1A"] },
  olive: { label: "Ô liu", colors: ["#F86718", "#AEBD02", "#F1EAD7", "#6F3C06"], bar: ["#F1EAD7", "#F1EAD7"], hidden: true },
  jungle: { label: "Rừng xanh", colors: ["#04550F", "#B7C83E", "#E3BD28", "#FFEEE9"], bar: ["#FFEEE9", "#FFEEE9"], hidden: true },
  diner: { label: "Quán ăn", colors: ["#B8171F", "#F9BD04", "#032D65", "#FDFDFF"], bar: ["#FDFDFF", "#FDFDFF"], hidden: true },
} satisfies Record<string, Look>;

export type Palette = keyof typeof PALETTES;

export const DEFAULT_PALETTE: Palette = "snowy";

const CHRISTMAS: Palette[] = ["snowy", "knit", "yule"];
/** It has snow, lights and hats. */
export const isChristmas = (palette: Palette) => CHRISTMAS.includes(palette);

/** The ones that can be chosen. */
export const SHOWN_PALETTES = (Object.keys(PALETTES) as Palette[]).filter((key) => !("hidden" in PALETTES[key]));

/** What the screen has for a saved palette. */
export function shownPalette(saved: Palette): Palette {
  return SHOWN_PALETTES.includes(saved) ? saved : DEFAULT_PALETTE;
}
