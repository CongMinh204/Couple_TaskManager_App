import type { CSSProperties } from "react";
import { HatShape } from "./scenery";

/* What the Christmas palettes put on the usual parts. Each is always on the page, and shown by CSS: the palette can be
   known only after the page is drawn. */

/** On the picture of a person, which must be positioned. */
export function SantaHat() {
  return (
    <svg
      viewBox="0 0 34 26"
      aria-hidden="true"
      className="pointer-events-none absolute -top-[46%] -left-[15%] hidden w-[92%] -rotate-13 overflow-visible noel:block"
    >
      <HatShape line="color-mix(in srgb, var(--base-ink) 45%, transparent)" />
    </svg>
  );
}

/** Snow that lies on a dark button, which must be positioned. */
export function SnowCap() {
  return (
    <svg
      viewBox="0 0 100 15"
      preserveAspectRatio="none"
      strokeWidth={0.7}
      aria-hidden="true"
      className="pointer-events-none absolute -top-1.5 -left-[3px] hidden h-[15px] w-[calc(100%+6px)] overflow-visible fill-snow stroke-[color-mix(in_srgb,var(--ink)_22%,transparent)] snowy:block knit:block"
    >
      <path d="M1 9C1 4 8 1.5 18 2c9-2.5 20-1.5 31-.8C60 0 72-.5 82 1.8 92 1.5 99 4 99 9c-1 3.5-5 3.5-7 .5-2 5.5-8 5.5-10.5.5-3 3-7 3-9.5-.3-3 5.3-9 5.8-12 .3-4 2.5-8 2.5-11-.2-3 4.5-8.5 4.5-11.5 0-3.5 2.7-7 2.5-9.5-.3C25 14.5 19 14.5 16.5 10c-2.5 2.8-6 2.8-8.5 0-2 3-6 3-7-1z" />
    </svg>
  );
}

const BULBS = ["var(--accent)", "var(--accent-2)", "var(--ink)"];
/** More would be too close to each other on a phone. */
const MOST = 12;

/**
 * Today's progress as a string of lights: a bulb for each task, on once so many are done. Of more than 12 tasks each
 * bulb stands for some; the first one is on after one task, and the last one only when all are done.
 */
export function Lights({ done, total, className = "" }: { done: number; total: number; className?: string }) {
  const count = Math.min(total, MOST);
  const lit = done && Math.max(1, Math.floor((done * count) / total));
  const cells = Math.max(1, count);
  // How far the wire hangs down between two of its ends.
  const sag = { "--sag": `min(8px, ${(100 / 7 / cells).toFixed(2)}cqw)` } as CSSProperties;
  return (
    <div aria-hidden="true" style={sag} className={`@container h-[30px] min-w-0 flex-1 ${className}`}>
      <div className="flex h-full">
        {Array.from({ length: cells }, (_, i) => {
          const color = BULBS[i % BULBS.length];
          const on = i < lit;
          return (
            <span key={i} className="relative flex-1">
              <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="absolute top-1.5 left-0 h-(--sag) w-full overflow-visible">
                <path
                  d="M0 0Q50 16 100 0"
                  fill="none"
                  strokeWidth={1.4}
                  vectorEffect="non-scaling-stroke"
                  className="stroke-[color-mix(in_srgb,var(--ink)_55%,var(--paper))]"
                />
              </svg>
              {count > 0 && (
                <span className="absolute top-[calc(5px+var(--sag))] left-1/2 h-4 w-3 -translate-x-1/2">
                  <span
                    style={{
                      background: `radial-gradient(closest-side, color-mix(in srgb, ${color} 75%, transparent), transparent)`,
                      animationDelay: `${-0.45 * i}s`,
                    }}
                    className={`absolute -top-[7px] -left-[9px] size-[30px] transition-opacity duration-400 ${
                      on ? "animate-[twinkle_2.6s_ease-in-out_infinite] opacity-85" : "opacity-0"
                    }`}
                  />
                  <svg width={12} height={16} viewBox="-6 0 12 16" className="absolute inset-0">
                    <path
                      d="M0 2.5C4.6 5 5.3 11 0 15-5.3 11-4.6 5 0 2.5z"
                      style={{ fill: on ? color : "var(--track)" }}
                      className={`transition-[fill] duration-300 ${on ? "" : "stroke-[color-mix(in_srgb,var(--ink)_34%,transparent)]"}`}
                    />
                    {on && <path d="M-1.8 6.5c-.7 1.5-.7 3 0 4.5" stroke="white" strokeWidth={1.2} strokeLinecap="round" fill="none" opacity={0.7} />}
                    <rect x={-2.5} width={5} height={4} rx={1} className="fill-ink" />
                  </svg>
                </span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
