"use client";

import type { Dim, Weather } from "@/lib/snow";
import { Couple, Ground, Pine } from "./scenery";
import { Snowfall, useSnowLevel } from "./snowfall";

/** The drawing has a square of this side. */
const SIDE = 232;
const back = (x: number) => 208 + 4 * Math.sin(x / 30);
const front = (x: number) => 214 + 2.5 * Math.sin(x / 21 + 1);

const WEATHER: Weather = {
  density: 1.5,
  size: [0.8, 2.1],
  crystals: 0.12,
  crystalSize: [3, 5],
  speed: 0.75,
  floor: (_x, _width, height) => 0.9 * height,
  stars: (width) =>
    [[60, 52, 1.1], [92, 28, 0.9], [150, 36, 1.2], [184, 76, 0.9], [36, 104, 1], [198, 124, 1]].map(([x, y, r]) => [
      (x * width) / SIDE,
      (y * width) / SIDE,
      r,
    ]),
};
/** Fainter behind the time and the song. */
const behindTime: Dim = (x, y, width) => {
  const [u, v] = [x, y].map((px) => (px * SIDE) / width);
  return u > 42 && u < 190 && v > 48 && v < 180 ? 0.3 : 1;
};

interface Look {
  gone: number;
  className: string;
}

/**
 * In the ring of a timer: a snow globe with the two of them. Snow piles up as the session goes on: `gone` is the part of
 * it that is over. What is written on it is in a `night`. `className` is the way to the ring, and `level` how much falls.
 */
export function Globe({ gone, level, className }: Look & { level: number }) {
  // In steps that cannot be seen, so that the drawing is not made anew every second.
  const pile = Math.round(2 * (16 - 27 * gone)) / 2;
  const box = { viewBox: `0 0 ${SIDE} ${SIDE}`, className: "absolute inset-0 size-full" };
  return (
    <div aria-hidden="true" className={`globe absolute hidden overflow-hidden rounded-full noel:block ${className}`}>
      <svg {...box}>
        <Ground hill={back} width={SIDE} height={SIDE} fill="color-mix(in srgb, var(--snow) 62%, var(--sky))" />
        <Pine x={66} y={212} size={0.62} />
        <Pine x={83} y={214} size={0.42} />
        <Pine x={160} y={212} size={0.55} />
        <Couple x={116.5} y={217} size={0.68} apart={8.5} />
        <g style={{ transform: `translateY(${pile}px)` }} className="transition-transform duration-1000 ease-linear">
          <Ground hill={front} width={SIDE} height={SIDE + 18} fill="var(--snow)" />
        </g>
      </svg>
      <Snowfall weather={WEATHER} level={level} dim={behindTime} />
      <svg {...box} fill="none" stroke="white" strokeWidth={5} strokeLinecap="round" opacity={0.3}>
        <path d="M34 82a88 88 0 0 1 42-44M88 32a88 88 0 0 1 9-3" />
      </svg>
    </div>
  );
}

/** It snows as Settings and the tasks of today say. */
export const SnowGlobe = (look: Look) => <Globe {...look} level={useSnowLevel()} />;
