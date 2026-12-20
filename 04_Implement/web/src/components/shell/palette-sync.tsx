"use client";

import { useEffect } from "react";
import { useSettings } from "@/hooks/use-account";
import { applyPalette } from "@/lib/palette-storage";

/** Keeps <html data-palette> in step with the saved setting (it can change on another device). */
export function PaletteSync() {
  const { data } = useSettings();
  const palette = data?.settings.palette;
  useEffect(() => {
    if (palette) applyPalette(palette);
  }, [palette]);
  return null;
}
