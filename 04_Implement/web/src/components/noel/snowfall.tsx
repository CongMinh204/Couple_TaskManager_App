"use client";

import { useEffect, useRef } from "react";
import { usePalette, useSnowfall } from "@/hooks/use-palette";
import { useDoneShare } from "@/hooks/use-tasks";
import { letItSnow, Snow, stopSnow, type Dim, type Weather } from "@/lib/snow";

/** The more of today's tasks are done, the more it snows: from two thirds of the usual to a third more. */
export const fuller = (doneShare: number) => 0.65 + 0.7 * doneShare;

export function useSnowLevel(): number {
  const share = useDoneShare();
  return useSnowfall() ? fuller(share) : 0;
}

/**
 * Snow over the whole of its parent, which must be positioned, in its colour. It falls while it can be seen, at the
 * `level` of now; another `weather` begins from the start.
 */
export function Snowfall({ weather, level, dim, className = "" }: { weather: Weather; level: number; dim?: Dim; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const snow = useRef<Snow>(null);
  const seen = useRef(false);
  const palette = usePalette();

  useEffect(() => {
    const mine = new Snow(canvas.current!, weather);
    snow.current = mine;
    const size = new ResizeObserver(() => mine.fit());
    const view = new IntersectionObserver(([{ isIntersecting }]) => {
      seen.current = isIntersecting;
      if (isIntersecting) letItSnow(mine);
      else stopSnow(mine);
    });
    size.observe(canvas.current!);
    view.observe(canvas.current!);
    return () => {
      size.disconnect();
      view.disconnect();
      stopSnow(mine);
    };
  }, [weather]);

  useEffect(() => {
    const mine = snow.current!;
    mine.fit(); // In the colour of this palette.
    mine.setLevel(level);
    if (dim) mine.dim = dim;
    if (seen.current) letItSnow(mine);
  }, [weather, level, dim, palette]);

  return <canvas ref={canvas} aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full ${className}`} />;
}
