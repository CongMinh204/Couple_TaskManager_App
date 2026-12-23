"use client";

import { useId, type ReactNode } from "react";

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  icon?: (selected: boolean) => ReactNode;
}

/** One choice out of a few, as outlined chips; the picked one is filled with ink (mockup SC-05, SC-07). */
export function ChipGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  className = "",
}: {
  label: string;
  value: T;
  options: ChipOption<T>[];
  onChange: (value: T) => void;
  /** The choice still shows, but cannot be changed. */
  disabled?: boolean;
  className?: string;
}) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((o) => (
        <label
          key={o.value}
          className="relative inline-flex cursor-pointer items-center gap-[5px] rounded-full border border-outline px-3 py-1.5 text-[13px] font-medium has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-disabled:cursor-auto has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={o.value === value}
            onChange={() => onChange(o.value)}
            disabled={disabled}
            className="sr-only"
          />
          {o.icon?.(o.value === value)}
          {o.label}
        </label>
      ))}
    </div>
  );
}
