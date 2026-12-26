"use client";

import { PALETTES } from "@/constants/palettes";
import { usePalette } from "@/hooks/use-palette";

/** The bar of the browser over a page that begins with a night. */
export const NightBar = () => <meta name="theme-color" content={PALETTES[usePalette()].bar[0]} />;
