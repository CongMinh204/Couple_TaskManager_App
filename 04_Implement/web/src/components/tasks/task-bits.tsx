import { Icon } from "@/components/ui/icons";
import { useTexts } from "@/i18n/use-texts";
import type { LabelDto, Priority } from "@/server/dtos/task";
import { labelStroke } from "./task-format";

/** 1–3 filled bars: Thấp, Vừa, Cao. */
export function PriorityBars({ priority }: { priority: Priority }) {
  const bars = priority === "high" ? 3 : priority === "medium" ? 2 : 1;
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="flex-none">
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
  );
}

/** Priority chip; Cao is filled with ink, Vừa with a tint, Thấp is outlined (mockup task row). */
export function PriorityChip({ priority }: { priority: Priority }) {
  const t = useTexts();
  return (
    <span
      className={`inline-flex h-5 items-center gap-1 rounded px-[7px] pl-[5px] text-xs font-semibold ${
        priority === "high"
          ? "bg-ink text-paper"
          : priority === "medium"
            ? "bg-accent-soft text-ink"
            : "text-ink-muted shadow-[inset_0_0_0_1px_var(--outline)]"
      }`}
    >
      <PriorityBars priority={priority} />
      {t.tasks.priorities[priority]}
    </span>
  );
}

export function LabelTag({ label }: { label: LabelDto }) {
  return (
    <span className="inline-flex items-center gap-[3px]">
      <Icon name="tag" size={13} stroke={labelStroke(label.color)} strokeWidth={2.2} />
      {label.name}
    </span>
  );
}

/** The square alone, 18 px and ink when ticked (mockup). */
export function CheckMark({ checked }: { checked: boolean }) {
  return (
    <span
      className={`grid size-[18px] flex-none place-items-center rounded transition-colors duration-150 ${
        checked ? "bg-ink" : "border-[1.5px] border-ink-muted"
      }`}
    >
      {/* Drawn when it is ticked. */}
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--paper)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={checked ? "" : "opacity-0"}>
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={checked ? 0 : 1}
          className="transition-[stroke-dashoffset] duration-300 ease-[var(--ease)]"
        />
      </svg>
    </span>
  );
}

/** Checkbox of a task or sub-task. */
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
      data-changes=""
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onChange?.(!checked);
      }}
      className="-m-[13px] grid size-11 flex-none place-items-center disabled:cursor-default"
    >
      <CheckMark checked={checked} />
    </button>
  );
}
