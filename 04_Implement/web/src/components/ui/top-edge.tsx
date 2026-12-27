"use client";

import { useSyncExternalStore } from "react";
import { PALETTES } from "@/constants/palettes";
import { usePalette } from "@/hooks/use-palette";

const watchScroll = (onChange: () => void) => {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
};

/** Whether a night as wide as the window goes through its upper edge. The lowest part of it is snow, like the page. */
const isNightAtEdge = () =>
  [...document.querySelectorAll(".scene")].some((night) => {
    const { left, right, top, bottom } = night.getBoundingClientRect();
    return top <= 0 && bottom > 12 && left < 1 && right > document.documentElement.clientWidth - 1;
  });

/**
 * What is over a page, the bar of the browser or the clock of a phone, takes the colour of what is right under it: of the
 * page or of a night. Most browsers read it from `theme-color`, an iPhone since iOS 26 from the strip. `night`: the page
 * begins with one. `line`: the one that tells of no connection stays over it.
 */
export function TopEdge({ night = false, line = false }: { night?: boolean; line?: boolean }) {
  const underNight = useSyncExternalStore(watchScroll, () => (window.scrollY > 0 ? isNightAtEdge() : night), () => night);
  const [ofNight, ofPage, ofLine] = PALETTES[usePalette()].bar;
  return (
    <>
      <meta name="theme-color" content={line ? ofLine : underNight ? ofNight : ofPage} />
      <EdgeStrip over={line ? "line" : underNight ? "night" : "page"} />
    </>
  );
}

/** See `edge` in globals.css. A `form` and any other `window` lie over the strip of the page, and bring one of their own. */
export const EdgeStrip = ({ over }: { over: "page" | "night" | "line" | "form" | "window" }) => (
  <div aria-hidden="true" data-over={over} className="edge" />
);
