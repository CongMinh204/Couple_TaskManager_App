interface Look {
  colors: readonly [string, string, string, string];
  /**
   * The bar of the browser or the phone over the page takes the colour of its top edge: on the five tabs, where the
   * palettes of a feast have the night sky, on the other screens, and under the line that tells of no connection.
   */
  bar: readonly [tabs: string, others: string, line: string];
  hidden?: true;
}

/**
 * The fixed colour palettes (SRS 4.1.1, BR-38). Values mirror globals.css. The `hidden` ones cannot be chosen for now:
 * whoever has one saved sees the default, and gets their own back once it is shown again.
 */
export const PALETTES = {
  snowy: { colors: ["#12392D", "#C8202F", "#EDB740", "#F8F4EC"], bar: ["#103228", "#F8F4EC", "#12392D"] },
  knit: { colors: ["#5E1524", "#2F6F55", "#E9A93C", "#FBF1E4"], bar: ["#5E1524", "#FBF1E4", "#5E1524"] },
  yule: { colors: ["#12302A", "#EDB740", "#E05C62", "#F6ECD8"], bar: ["#0B1F1A", "#0B1F1A", "#F6ECD8"] },
  newyear: { colors: ["#16224F", "#CD2C63", "#F2BD4B", "#F8F5FB"], bar: ["#0F1837", "#F8F5FB", "#16224F"] },
  olive: { colors: ["#F86718", "#AEBD02", "#F1EAD7", "#6F3C06"], bar: ["#F1EAD7", "#F1EAD7", "#6F3C06"], hidden: true },
  jungle: { colors: ["#04550F", "#B7C83E", "#E3BD28", "#FFEEE9"], bar: ["#FFEEE9", "#FFEEE9", "#04550F"], hidden: true },
  diner: { colors: ["#B8171F", "#F9BD04", "#032D65", "#FDFDFF"], bar: ["#FDFDFF", "#FDFDFF", "#032D65"], hidden: true },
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
