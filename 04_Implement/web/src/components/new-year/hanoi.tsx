"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useFireworks, usePalette } from "@/hooks/use-palette";
import { useDoneShare } from "@/hooks/use-tasks";
import { withNewYear } from "@/lib/new-year-show";

/*
 * Where New Year's Eve in Hanoi is on the page, in the palette of that name (lib/new-year, new-year.css). Each part is always
 * on the page and shown by CSS: until the drawings are there it is an empty night.
 */
const useIsNewYear = () => usePalette() === "newyear";

/**
 * Petals that sink behind every screen. The drawings follow Settings, the tasks of today and the `tab`: each of the five
 * has a sight of its own, by its place in the navigation. `className` keeps the petals beside the sidebar.
 */
export function HanoiPage({ tab, className }: { tab: number; className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const on = useIsNewYear();
  const fireworks = useFireworks();
  const share = useDoneShare();
  useEffect(() => {
    if (!on) return;
    return withNewYear((show) => {
      show.set({ fireworks, share });
      return () => show.set({ fireworks: false, share });
    });
  }, [on, fireworks, share]);
  useEffect(() => {
    // The other screens keep the sight of the tab before them.
    if (on && tab >= 0) return withNewYear((show) => show.go(tab));
  }, [on, tab]);
  useEffect(() => {
    if (on) return withNewYear((show) => show.petals(canvas.current!));
  }, [on]);
  return (
    <div aria-hidden="true" className={`pointer-events-none fixed inset-x-0 top-0 -z-10 hidden h-lvh newyear:block ${className}`}>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}

/** Behind the sidebar, whose words end at `--words`; a branch of peach blossom hangs over its corner. */
export function HanoiSidebar() {
  const night = useRef<HTMLDivElement>(null);
  const corner = useRef<HTMLDivElement>(null);
  const computer = useMediaQuery("(min-width: 880px)");
  const on = useIsNewYear() && computer;
  useEffect(() => {
    if (on) return withNewYear((show) => show.side(night.current!, corner.current!));
  }, [on]);
  return (
    <div aria-hidden="true" className="hidden newyear:contents">
      <div className="absolute inset-0 -z-1 overflow-hidden">
        {/* In a low window the lake sinks below it, and the sights stay under the words. */}
        <div ref={night} className="scene ny-sky relative h-full min-h-[calc(var(--words)+270px)]" />
      </div>
      <div ref={corner} className="pointer-events-none absolute inset-0 overflow-hidden" />
    </div>
  );
}

/** Behind the title of a phone's tab: see TitleNight. */
export function HanoiTitle({ className }: { className: string }) {
  const night = useRef<HTMLDivElement>(null);
  const phone = useMediaQuery("(width < 880px)");
  const on = useIsNewYear() && phone;
  // Before the browser paints: the picture goes on from the title of the last tab.
  useLayoutEffect(() => {
    if (on) return withNewYear((show) => show.band(night.current!));
  }, [on]);
  return (
    <div
      ref={night}
      aria-hidden="true"
      className={`scene scene-top ny-sky absolute -top-(--top) -bottom-[9px] -z-10 hidden overflow-hidden max-[880px]:newyear:block ${className}`}
    />
  );
}

/**
 * In the ring of a timer: the last minutes of the year by the lake. `left`, in ms, is what its clock has to midnight, and
 * with `gone`, the part of the session that is over, more and more windows are lit. What is written on it is in a `night`.
 */
export function Midnight({ gone, left, className }: { gone: number; left: number; className: string }) {
  const ring = useRef<HTMLDivElement>(null);
  const now = useRef({ gone, left });
  const shown = useRef<(gone: number, left: number) => void>(undefined);
  const on = useIsNewYear();
  useEffect(() => {
    now.current = { gone, left };
    shown.current?.(gone, left);
  }, [gone, left]);
  useEffect(() => {
    if (!on) return;
    return withNewYear((show) => {
      const { tell, end } = show.midnight(ring.current!);
      shown.current = tell;
      tell(now.current.gone, now.current.left);
      return () => {
        shown.current = undefined;
        end();
      };
    });
  }, [on]);
  return <div ref={ring} aria-hidden="true" className={`globe ny-sky ny-globe absolute hidden overflow-hidden rounded-full newyear:block ${className}`} />;
}
