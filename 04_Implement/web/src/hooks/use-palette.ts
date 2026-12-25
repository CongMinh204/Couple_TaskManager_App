"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_PALETTE, isChristmas, type Palette } from "@/constants/palettes";
import { useSettings } from "./use-account";

const watchPalette = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-palette"] });
  return () => observer.disconnect();
};

/** The palette on the screen, also before the settings are known. Only for what CSS cannot do: it knows it earlier. */
export function usePalette(): Palette {
  return useSyncExternalStore(
    watchPalette,
    () => document.documentElement.dataset.palette as Palette,
    () => DEFAULT_PALETTE,
  );
}

/** "Tuyết rơi" in Settings. It is off until these are known. */
export const useSnowfall = () => useSettings().data?.settings.snowfall ?? false;

/** Whether the end of a day's work is celebrated with snow. */
export function useSnowParties(): boolean {
  const on = useSnowfall();
  return isChristmas(usePalette()) && on;
}
