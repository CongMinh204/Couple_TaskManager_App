import { shownPalette, type Palette } from "@/constants/palettes";
import type { LabelColor } from "@/shared/label-schema";

type Names = Record<LabelColor, string>;

/** The six that every palette calls the same, each in a shade of its own (`--label-…` in globals.css). */
const OTHERS = { orange: "Cam", pink: "Hồng", purple: "Tím", blue: "Xanh dương", green: "Xanh lá", brown: "Nâu" };

const NAMES: Partial<Record<Palette, Names>> & { snowy: Names } = {
  snowy: { "accent-2": "Vàng", accent: "Đỏ", muted: "Nhạt", ink: "Xanh thông", ...OTHERS },
  knit: { "accent-2": "Vàng", accent: "Xanh thông", muted: "Nhạt", ink: "Đỏ rượu", ...OTHERS },
  yule: { "accent-2": "Đỏ san hô", accent: "Vàng", muted: "Nhạt", ink: "Kem", ...OTHERS },
};

/** What the colours are called on the screen of a saved palette. */
export const colorNames = (saved: Palette): Names => NAMES[shownPalette(saved)] ?? NAMES.snowy;
