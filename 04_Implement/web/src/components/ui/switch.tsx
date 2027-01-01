"use client";

interface Look {
  checked: boolean;
  /** The one of the account menu. */
  mini?: boolean;
}

/** The switch alone, ink when on. For a row that is one as a whole. */
export function SwitchMark({ checked, mini = false }: Look) {
  const [box, dot, on] = mini ? ["h-6 w-10", "size-4", "translate-x-4"] : ["h-7 w-12", "size-5", "translate-x-5"];
  return (
    <span
      className={`relative block flex-none rounded-full transition-colors duration-150 ease-(--ease) ${box} ${
        checked ? "bg-ink" : "bg-track shadow-[inset_0_0_0_1px_var(--ink-muted)]"
      }`}
    >
      <span
        className={`absolute top-1 left-1 rounded-full transition-[translate,background-color] duration-150 ease-(--ease) ${dot} ${
          checked ? `${on} bg-paper` : "bg-ink-muted"
        }`}
      />
    </span>
  );
}

/** On/off switch. `disabled` it is faded: it cannot be changed, or is just being changed. */
export function Switch({
  label,
  disabled,
  onChange,
  ...look
}: Look & { label: string; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={look.checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!look.checked)}
      className="flex-none rounded-full transition-opacity duration-200 disabled:opacity-45"
    >
      <SwitchMark {...look} />
    </button>
  );
}
