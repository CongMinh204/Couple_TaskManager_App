"use client";

interface Look {
  checked: boolean;
  small?: boolean;
}

/** The switch alone, ink when on: 46×28 in the forms, `small` in Settings (mockup). For a row that is one as a whole. */
export function SwitchMark({ checked, small = false }: Look) {
  const track = checked ? "bg-ink" : small ? "bg-track shadow-[inset_0_0_0_1px_var(--ink-muted)]" : "bg-outline";
  const knob = checked ? "translate-x-[18px] bg-paper" : small ? "bg-ink-muted" : "bg-white";
  return (
    <span className={`relative block flex-none rounded-full transition-colors duration-200 ${small ? "h-[26px] w-11" : "h-7 w-[46px]"} ${track}`}>
      <span
        className={`absolute top-[3px] left-[3px] rounded-full transition-transform duration-200 ease-[var(--ease)] ${small ? "size-5" : "size-[22px]"} ${knob}`}
      />
    </span>
  );
}

/** On/off switch. */
export function Switch({ label, onChange, ...look }: Look & { label: string; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={look.checked}
      aria-label={label}
      onClick={() => onChange(!look.checked)}
      className="flex-none rounded-full"
    >
      <SwitchMark {...look} />
    </button>
  );
}
