"use client";

/** On/off switch (mockup: 46×28, ink when on). */
export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative h-7 w-[46px] flex-none rounded-full bg-outline transition-colors duration-200 aria-checked:bg-ink"
    >
      <span
        className={`absolute top-[3px] left-[3px] size-[22px] rounded-full transition-transform duration-200 ease-[var(--ease)] ${
          checked ? "translate-x-[18px] bg-paper" : "bg-white"
        }`}
      />
    </button>
  );
}
