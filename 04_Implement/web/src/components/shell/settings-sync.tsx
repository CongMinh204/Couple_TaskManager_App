"use client";

import { useEffect } from "react";
import { useSettings } from "@/hooks/use-account";
import { applyLanguage } from "@/i18n/in-language";
import { applyPalette } from "@/lib/palette-storage";

/** Keeps the palette and the language of the page in step with the saved settings (they can change on another device). */
export function SettingsSync() {
  const { palette, language } = useSettings().data?.settings ?? {};
  useEffect(() => {
    if (palette) applyPalette(palette);
  }, [palette]);
  useEffect(() => {
    if (language) applyLanguage(language);
  }, [language]);
  return null;
}
