"use client";

/** On/off switch (mockup: 44×26, ink when on). */
export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative h-[26px] w-11 flex-none rounded-full bg-track transition-colors duration-200 aria-checked:bg-ink"
    >
      <span
        className={`absolute top-[3px] left-[3px] size-5 rounded-full bg-paper shadow transition-transform duration-200 ease-[var(--ease)] ${
          checked ? "translate-x-[18px]" : ""
        }`}
      />
    </button>
  );
}
