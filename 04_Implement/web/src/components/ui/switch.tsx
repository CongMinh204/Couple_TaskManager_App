"use client";

interface Look {
  checked: boolean;
  small?: boolean;
  /** The one of the account menu. */
  mini?: boolean;
}

/** The switch alone, ink when on: 46×28 in the forms, `small` in Settings, `mini` in the account menu (mockup). For a row that is one as a whole. */
export function SwitchMark({ checked, small = false, mini = false }: Look) {
  const quiet = small || mini;
  const track = checked ? "bg-ink" : quiet ? "bg-track shadow-[inset_0_0_0_1px_var(--ink-muted)]" : "bg-outline";
  // While the button around it is held, the knob is a little longer, towards the side it goes to.
  const [box, dot, on] = mini
    ? ["h-6 w-10", "h-[18px] w-[18px] in-[button:active]:w-[22px]", "translate-x-4 in-[button:active]:translate-x-3"]
    : small
      ? ["h-[26px] w-11", "h-5 w-5 in-[button:active]:w-6", "translate-x-[18px] in-[button:active]:translate-x-[14px]"]
      : ["h-7 w-[46px]", "h-[22px] w-[22px] in-[button:active]:w-[26px]", "translate-x-[18px] in-[button:active]:translate-x-[14px]"];
  const knob = checked ? `${on} bg-paper` : quiet ? "bg-ink-muted" : "bg-white";
  return (
    <span className={`relative block flex-none rounded-full transition-colors duration-200 ${box} ${track}`}>
      <span
        className={`absolute top-[3px] left-[3px] rounded-full transition-[translate,width] duration-200 ease-[var(--spring)] ${dot} ${knob}`}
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
