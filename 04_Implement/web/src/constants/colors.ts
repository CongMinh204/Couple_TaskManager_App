import { shownPalette, type Palette } from "@/constants/palettes";
import type { Texts } from "@/i18n/vi";
import type { LabelColor } from "@/shared/label-schema";

/** What the label colours are called on the screen of a saved palette. */
export function colorNames({ colors }: Texts, saved: Palette): Record<LabelColor, string> {
  const shown = shownPalette(saved);
  return shown in colors ? colors[shown as keyof typeof colors] : colors.snowy;
}
