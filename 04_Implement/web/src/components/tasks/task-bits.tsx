import type { LabelDto, Priority } from "@/server/dtos/task";
import { labelColor, PRIORITY_LABELS } from "./task-format";

/** Priority chip with 1–3 bars; Cao is filled (mockup task row). */
export function PriorityChip({ priority }: { priority: Priority }) {
  const bars = priority === "high" ? 3 : priority === "medium" ? 2 : 1;
  const filled = priority === "high";
  return (
    <span
      className={`inline-flex h-5 items-center gap-1 rounded px-[7px] pl-[5px] text-xs font-semibold ${
        filled ? "bg-ink text-paper" : "text-ink-muted shadow-[inset_0_0_0_1px_var(--hairline)]"
      }`}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={1 + i * 3.8}
            y={[7.5, 4.5, 1][i]}
            width="2.4"
            height={[3.5, 6.5, 10][i]}
            rx=".6"
            fill="currentColor"
            opacity={i < bars ? 1 : 0.3}
          />
        ))}
      </svg>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

export function LabelTag({ label }: { label: LabelDto }) {
  return (
    <span className="inline-flex items-center gap-[3px]">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={labelColor(label.color)} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l7.9 7.9a1.4 1.4 0 0 1 0 2l-6.1 6.1a1.4 1.4 0 0 1-2 0z" />
        <circle cx="8.3" cy="8.3" r="1.3" />
      </svg>
      {label.name}
    </span>
  );
}

/** Square checkbox of a task or sub-task (mockup: 18 px, ink when ticked). */
export function CheckBox({
  checked,
  label,
  disabled,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onChange?.(!checked);
      }}
      className="-m-[13px] grid size-11 flex-none place-items-center disabled:cursor-default"
    >
      <span
        className={`grid size-[18px] place-items-center rounded transition-colors duration-150 ${
          checked ? "bg-ink" : "border-[1.5px] border-ink-muted"
        }`}
      >
        {checked && (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--paper)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        )}
      </span>
    </button>
  );
}
