import { Icon } from "@/components/ui/icons";
import { isDue } from "@/lib/habits";
import type { HabitDto } from "@/server/dtos/habit";
import type { HabitColor, HabitIcon } from "@/shared/habit-schema";
import { HABIT_FILL, HABIT_ON } from "./habit-colors";

const DISC: Record<HabitColor, string> = {
  "accent-2": "fill-accent-2",
  accent: "fill-accent",
  ink: "fill-ink",
  muted: "fill-track stroke-ink",
};

const LINE = 4.5;
const AROUND = 2 * Math.PI * 25.5;

/** A part of the ring in the box of 56 × 56, from the top on. */
function Arc({ from = 0, length = AROUND, className }: { from?: number; length?: number; className: string }) {
  return (
    <circle
      cx={28}
      cy={28}
      r={25.5}
      strokeDasharray={length < AROUND ? `${length} ${AROUND}` : undefined}
      transform={`rotate(${(360 * from) / AROUND - 90} 28 28)`}
      className={className}
    />
  );
}

/**
 * The icon of a habit, and around it the checks of today: a part of the ring for each one up to a target of 12, else a
 * line that grows. Closed, the day is done; also after more checks than needed (BR-27). Dots stand for a day off, and for
 * a habit that has not started.
 */
export function HabitRing({ habit, today, className }: { habit: HabitDto; today: string; className: string }) {
  const { icon, color, dailyTarget: target, todayCount: count } = habit;
  const parts = target <= 12 ? target : 1;
  const gap = LINE + (parts <= 8 ? 4 : 3.2);
  const off = habit.startDate > today || (!count && !isDue(habit, today));
  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      strokeWidth={LINE}
      strokeLinecap="round"
      aria-hidden="true"
      className={`flex-none ${className}`}
    >
      {off ? (
        <circle cx={28} cy={28} r={25.5} strokeWidth={2} strokeDasharray={`0.1 ${AROUND / 36 - 0.1}`} className="stroke-ink-muted" />
      ) : (
        <>
          {parts > 1 ? (
            Array.from({ length: parts }, (_, i) => (
              <Arc
                key={i}
                from={(i * AROUND) / parts + gap / 2}
                length={AROUND / parts - gap}
                className={`transition-[stroke] duration-300 ${i < count ? "stroke-ink" : "stroke-track"}`}
              />
            ))
          ) : (
            <>
              <Arc className="stroke-track" />
              {count > 0 && count < target && (
                <Arc
                  from={LINE / 2}
                  length={Math.max(0.1, (AROUND * count) / target - LINE)}
                  className="stroke-ink transition-[stroke-dasharray] duration-300"
                />
              )}
            </>
          )}
          <Arc className={`stroke-ink transition-opacity duration-300 ${count < target ? "opacity-0" : ""}`} />
        </>
      )}
      <circle cx={28} cy={28} r={color === "muted" ? 19.5 : 20} strokeWidth={1} className={DISC[color]} />
      <Icon name={icon} x={16.5} y={16.5} size={23} strokeWidth={1.9} className={HABIT_ON[color]} />
    </svg>
  );
}

/** The icon alone on its colour: in the form, and once the habit is archived. */
export function HabitPicture({ icon, color, className }: { icon: HabitIcon; color: HabitColor; className: string }) {
  return (
    <span
      className={`grid flex-none place-items-center rounded-full ${HABIT_FILL[color]} ${HABIT_ON[color]} ${
        color === "muted" ? "border border-ink" : ""
      } ${className}`}
    >
      <Icon name={icon} size={24} />
    </span>
  );
}
