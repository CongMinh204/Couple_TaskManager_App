"use client";

import { memo, useCallback, useId, useState, type CSSProperties } from "react";

const { sin, round, floor } = Math;
const HEIGHT = 30;
/** Where the cord burns with nothing done yet, and what the rocket takes at its other end. */
const START = 6;
const ROCKET = 28;
const cordAt = (x: number) => 15.5 + 2 * sin((x - START) / 17);
/** Always the same number from 0 to 1 for the same `n`. */
const dice = (n: number) => {
  const v = sin(n * 127.1 + 3.7) * 43758.5453;
  return v - floor(v);
};

const ROSE = "var(--accent)";
const GOLD = "var(--accent-2)";

/** The cord from its beginning to the rocket. */
const cord = (end: number) =>
  Array.from({ length: floor((end - 4) / 3) + 1 }, (_, i) => `${i ? "L" : "M"}${4 + 3 * i} ${cordAt(4 + 3 * i).toFixed(2)}`).join("");
const countOf = (end: number) => round((end - 12) / 6.4);

/** What still is to burn. */
const Crackers = memo(function Crackers({ end }: { end: number }) {
  const count = countOf(end);
  return (
    <>
      <path d={cord(end)} className="stroke-ink" strokeWidth={1.5} strokeLinecap="round" />
      {Array.from({ length: count }, (_, i) => {
        const x = 9 + (i * (end - 14)) / (count - 1);
        const lean = 26 + 16 * (dice(i + 5) - 0.5);
        const [paper, bands] = i % 5 === 2 ? [GOLD, ROSE] : [ROSE, GOLD];
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${cordAt(x).toFixed(1)}) rotate(${round(i % 2 ? 180 + lean : -lean)})`}>
            <rect x={-2.2} y={0.6} width={4.4} height={10.6} rx={1.3} fill={paper} strokeWidth={0.7} className="stroke-[color-mix(in_srgb,var(--ink)_55%,transparent)]" />
            <path d="M-1.9 3.3h3.8M-1.9 8.5h3.8" stroke={bands} strokeWidth={1.1} />
          </g>
        );
      })}
    </>
  );
});

/** What is left of it: the trace of the cord, and red paper. */
const Scraps = memo(function Scraps({ end }: { end: number }) {
  return (
    <>
      <path d={cord(end)} className="stroke-[color-mix(in_srgb,var(--ink)_34%,var(--paper))]" strokeWidth={1.8} strokeLinecap="round" strokeDasharray=".1 4.5" />
      {Array.from({ length: round(1.7 * countOf(end)) }, (_, i) => {
        const x = 3 + dice(i + 61) * (end - 6);
        const y = cordAt(x) + (dice(i + 17) - 0.42) * 19;
        const color = i % 4 ? `${ROSE} ${38 + 22 * (i % 2)}%` : `${GOLD} 70%`;
        return (
          <rect
            key={i}
            x={-1.7}
            y={-1.1}
            width={3.4}
            height={2.2}
            rx={0.5}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${round(dice(i + 33) * 180)})`}
            fill={`color-mix(in srgb, ${color}, var(--paper))`}
          />
        );
      })}
    </>
  );
});

const EMBERS = [[-9, -10], [-13, -2], [-6, 9], [5, -12]];
const layer = "absolute inset-0 size-full overflow-visible";
const burning = "transition-[clip-path] duration-700 ease-(--ease)";

/**
 * Today's progress as a string of firecrackers. It burns towards a rocket and leaves its red paper behind; when all is
 * done, the rocket goes up.
 */
export function Firecrackers({ done, total, className = "" }: { done: number; total: number; className?: string }) {
  const glow = useId();
  const [width, setWidth] = useState(0);
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const end = width - ROCKET;
  const all = total > 0 && done === total;
  const fire = START + (total && (done / total) * (end - START));
  const box = { viewBox: `0 0 ${width} ${HEIGHT}`, fill: "none" };
  return (
    <div ref={ref} aria-hidden="true" className={`relative h-[30px] min-w-0 flex-1 ${className}`}>
      {end > 2 * ROCKET && (
        <>
          <svg {...box} style={{ clipPath: `inset(-6px ${width - fire}px -6px -4px)` }} className={`${layer} ${burning}`}>
            <Scraps end={end} />
          </svg>
          <svg {...box} style={{ clipPath: `inset(-6px 0 -6px ${all ? width : fire}px)` }} className={`${layer} ${burning}`}>
            <Crackers end={end} />
          </svg>
          <svg
            {...box}
            className={`${layer} ${
              all
                ? "translate-x-15 -translate-y-[46px] opacity-0 [transition:translate_0.7s_cubic-bezier(0.6,0,0.9,0.5)_0.5s,opacity_0.2s_1s]"
                : "transition-opacity duration-300"
            }`}
          >
            <g transform={`translate(${end + 2} 18) rotate(52)`} strokeLinejoin="round" strokeWidth={1.1} className="stroke-ink">
              <path d="M0-3V10" strokeWidth={1.6} strokeLinecap="round" className="stroke-[color-mix(in_srgb,var(--ink)_55%,var(--accent-2))]" />
              <path d="M-4.5-19h9V-1h-9z" fill={ROSE} />
              <path d="M-4.5-14.5l9-3v3.6l-9 3zM-4.5-7.5l9-3v3.6l-9 3z" fill={GOLD} stroke="none" />
              <path d="M-6-19 0-27.5 6-19z" fill={GOLD} />
            </g>
          </svg>
          {/* A picture of its own: only it is painted again and again. */}
          <svg
            viewBox="-14 -14 28 28"
            style={{ transform: `translate(${fire - 14}px, ${cordAt(fire) - 14}px)` }}
            className={`absolute top-0 left-0 size-7 overflow-visible will-change-transform [transition:transform_0.7s_var(--ease),opacity_0.2s] ${all ? "opacity-0 delay-500" : ""}`}
          >
            <radialGradient id={glow}>
              <stop stopColor={GOLD} stopOpacity={0.75} />
              <stop offset="1" stopColor={GOLD} stopOpacity={0} />
            </radialGradient>
            <circle r={13} fill={`url(#${glow})`} />
            <path
              d="M0-10 1.5-3 7-7 3-1.5 10 0 3 1.5 7 7 1.5 3 0 10-1.5 3-7 7-3 1.5-10 0-3-1.5-7-7-1.5-3z"
              fill={GOLD}
              stroke={ROSE}
              strokeWidth={0.8}
              className="animate-[ny-flicker_0.42s_steps(2,jump-none)_infinite]"
            />
            <circle r={2.7} className="fill-paper" />
            {EMBERS.map(([x, y], i) => (
              <circle
                key={i}
                r={1.2}
                fill={ROSE}
                style={{ "--dx": `${x}px`, "--dy": `${y}px`, animationDelay: `${-0.2 * i}s` } as CSSProperties}
                className="animate-[ny-ember_0.8s_linear_infinite]"
              />
            ))}
          </svg>
        </>
      )}
    </div>
  );
}
