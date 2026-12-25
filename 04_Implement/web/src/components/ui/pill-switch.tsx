"use client";

/** One of a few views in a round track; the picked one sits on paper (mockup: Tháng / Tuần, Hẹn giờ / Bấm giờ). */
export function PillSwitch<T extends string>({
  label,
  value,
  options,
  onChange,
  item = "px-3 py-[5px]",
  raised = false,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  /** Padding of one item; the boards use a few sizes. */
  item?: string;
  /** The week boards lift the picked item off the track. */
  raised?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full bg-track p-[3px] text-[13px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-full whitespace-nowrap text-ink-muted aria-pressed:bg-paper aria-pressed:font-semibold aria-pressed:text-ink ${item} ${
            raised ? "font-medium aria-pressed:shadow-[0_1px_3px_color-mix(in_srgb,var(--shade)_18%,transparent)]" : ""
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
