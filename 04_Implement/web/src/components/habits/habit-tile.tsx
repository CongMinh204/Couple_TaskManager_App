import { Icon } from "@/components/ui/icons";
import type { HabitColor, HabitIcon } from "@/shared/habit-schema";

/** A surface in the colour of a habit, with what is written on it. */
export const HABIT_FILL: Record<HabitColor, string> = {
  "accent-2": "bg-accent-2 text-ink",
  accent: "bg-accent text-on-accent",
  ink: "bg-ink text-paper",
  muted: "bg-track text-ink",
};

const AROUND = 150.8; // 2π × 24

/** The icon of a habit on its colour. `progress`, from 0 to 1, is a ring around it. */
export function HabitTile({
  icon,
  color,
  progress,
  large = false,
}: {
  icon: HabitIcon;
  color: HabitColor;
  progress?: number;
  large?: boolean;
}) {
  return (
    <span
      className={`relative grid flex-none place-items-center ${large ? "size-14 rounded-2xl" : "size-[46px] rounded-xl"} ${HABIT_FILL[color]}`}
    >
      {progress !== undefined && (
        <svg
          width={56}
          height={56}
          viewBox="0 0 56 56"
          fill="none"
          strokeWidth={3}
          aria-hidden="true"
          className="absolute -inset-[5px] -rotate-90"
        >
          <circle cx={28} cy={28} r={24} className="stroke-outline" />
          <circle
            cx={28}
            cy={28}
            r={24}
            strokeLinecap="round"
            strokeDasharray={AROUND}
            strokeDashoffset={AROUND * (1 - Math.min(progress, 1))}
            className="stroke-ink transition-[stroke-dashoffset] duration-300"
          />
        </svg>
      )}
      <Icon name={icon} size={large ? 24 : 20} />
    </span>
  );
}
