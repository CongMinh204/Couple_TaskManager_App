"use client";

import { Icon } from "./icons";

/** A number between − and + (board "Căn ảnh"). The browser's own slider lies over the drawn one and takes the input. */
export function Slider({
  label,
  min,
  max,
  value,
  unit,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  unit: string;
  onChange: (value: number) => void;
}) {
  const part = `${((value - min) / (max - min)) * 100}%`;
  return (
    <div className="flex w-full max-w-[280px] items-center gap-3">
      <Icon name="minus" size={16} />
      <div className="relative h-4 flex-1">
        <input
          type="range"
          aria-label={label}
          aria-valuetext={`${value}${unit}`}
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          // Its handle moves between its own edges, the drawn one between the ends of the line.
          className="peer absolute -top-[3px] -left-[11px] m-0 h-[22px] w-[calc(100%+22px)] cursor-pointer opacity-0"
        />
        <span className="pointer-events-none absolute inset-x-0 top-1.5 h-1 rounded-[2px] bg-track" />
        <span className="pointer-events-none absolute top-1.5 left-0 h-1 rounded-[2px] bg-ink" style={{ width: part }} />
        <span
          className="pointer-events-none absolute -top-[3px] size-[22px] -translate-x-1/2 rounded-full bg-ink outline-offset-2 outline-ink peer-focus-visible:outline-2"
          style={{ left: part }}
        />
      </div>
      <Icon name="plus" size={16} />
    </div>
  );
}
