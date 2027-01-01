"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_PALETTE, isChristmas, type Palette } from "@/constants/palettes";
import { newYearParty } from "@/lib/new-year-show";
import { snowParty } from "@/lib/snow-party";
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

/** "Pháo hoa" there. */
export const useFireworks = () => useSettings().data?.settings.fireworks ?? false;

/** What the palette has for the end of a day's work, if Settings let it: much snow, or fireworks that write the year. */
export function useParty(): (() => void) | undefined {
  const palette = usePalette();
  const snowfall = useSnowfall();
  const fireworks = useFireworks();
  if (palette === "newyear") return fireworks ? newYearParty : undefined;
  return isChristmas(palette) && snowfall ? snowParty : undefined;
}
