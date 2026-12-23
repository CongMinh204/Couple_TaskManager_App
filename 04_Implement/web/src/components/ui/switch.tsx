"use client";

/** On/off switch, ink when on: 46×28 in the forms, `small` in Settings (mockup). */
export function Switch({
  label,
  checked,
  small = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  small?: boolean;
  onChange: (v: boolean) => void;
}) {
  const look = small
    ? "h-[26px] w-11 bg-track not-aria-checked:shadow-[inset_0_0_0_1px_var(--ink-muted)]"
    : "h-7 w-[46px] bg-outline";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative flex-none rounded-full transition-colors duration-200 aria-checked:bg-ink ${look}`}
    >
      <span
        className={`absolute top-[3px] left-[3px] rounded-full transition-transform duration-200 ease-[var(--ease)] ${
          small ? "size-5" : "size-[22px]"
        } ${checked ? "translate-x-[18px] bg-paper" : small ? "bg-ink-muted" : "bg-white"}`}
      />
    </button>
  );
}
