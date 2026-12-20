"use client";

import { normalizeInviteInput } from "@/shared/invite-code";

/** Six boxes over one real input: paste, autofill and screen readers just work. */
export function CodeInput({ value, onChange, invalid }: { value: string; onChange: (v: string) => void; invalid: boolean }) {
  return (
    <div className="relative mx-auto flex gap-2">
      {Array.from({ length: 6 }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={`grid h-[50px] w-[42px] place-items-center rounded-lg border-[1.5px] bg-paper text-[22px] font-bold ${
            invalid ? "border-danger" : value.length === i ? "border-ink" : "border-[color-mix(in_srgb,var(--ink)_35%,transparent)]"
          }`}
        >
          {value[i] ?? ""}
        </span>
      ))}
      <input
        aria-label="Mã của người ấy"
        aria-invalid={invalid}
        autoComplete="one-time-code"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={12}
        value={value}
        onChange={(e) => onChange(normalizeInviteInput(e.target.value))}
        className="absolute inset-0 w-full cursor-text bg-transparent text-transparent caret-transparent outline-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
      />
    </div>
  );
}
