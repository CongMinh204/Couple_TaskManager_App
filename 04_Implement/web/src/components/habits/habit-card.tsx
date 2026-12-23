import Link from "next/link";
import { dayMonth } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import type { HabitDto } from "@/server/dtos/habit";
import { HabitTile } from "./habit-tile";
import { CheckButton, isCounting, todayWords } from "./habit-today";

const card = "relative flex items-center rounded-[10px] border border-hairline bg-surface p-3";
/** The name opens the habit from anywhere on its card, except the buttons (`relative`). */
const name = "font-semibold wrap-break-word after:absolute after:inset-0 after:rounded-[10px]";

/** SC-09 fields 2 and 3. Without `onCheck` there is no button; before the start date it cannot be pressed. */
export function HabitCard({ habit, today, onCheck }: { habit: HabitDto; today: string; onCheck?: (delta: number) => void }) {
  const { startDate, dailyTarget, todayCount, unit } = habit;
  const started = startDate <= today;
  return (
    <li className={`${card} gap-3.5`}>
      <HabitTile icon={habit.icon} color={habit.color} progress={dailyTarget > 1 ? todayCount / dailyTarget : undefined} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Link href={`/habits/${habit.id}`} className={name}>
          {habit.name}
        </Link>
        {/* The streak goes to the next line as a whole. */}
        <p className="flex flex-wrap gap-x-2.5 text-[12px] text-ink-muted">
          {!started && `Bắt đầu ${dayMonth(startDate)}`}
          {started &&
            (isCounting(habit, today) ? (
              <span className="min-w-0 wrap-break-word">
                hôm nay{" "}
                <b className="text-ink">
                  {todayCount}/{dailyTarget}
                </b>{" "}
                {unit}
              </span>
            ) : (
              <span className={habit.isDoneToday ? "font-bold text-ink" : ""}>{todayWords(habit, today)}</span>
            ))}
          {started && (
            <span className="inline-flex items-center gap-[3px]">
              <Icon name="flame" size={13} />
              <span className="sr-only">Chuỗi</span>
              <b className="text-ink">{habit.currentStreak}</b> ngày
            </span>
          )}
        </p>
      </div>
      {onCheck && <CheckButton habit={habit} disabled={!started} onCheck={onCheck} />}
    </li>
  );
}

/** SC-09 field 4. The partner's have no buttons. */
export function ArchivedCard({
  habit,
  busy,
  onRestore,
  onDelete,
}: {
  habit: HabitDto;
  busy?: boolean;
  onRestore?: () => void;
  onDelete?: () => void;
}) {
  return (
    <li className={`${card} gap-3 ${onDelete ? "pr-0" : ""}`}>
      <HabitTile icon={habit.icon} color={habit.color} />
      <Link href={`/habits/${habit.id}`} className={`min-w-0 flex-1 ${name}`}>
        {habit.name}
      </Link>
      {onRestore && (
        <button
          type="button"
          aria-label={`Khôi phục ${habit.name}`}
          disabled={busy}
          onClick={onRestore}
          className="relative h-9 flex-none rounded-lg bg-track px-3 text-[13px] font-semibold whitespace-nowrap disabled:opacity-50"
        >
          Khôi phục
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          aria-label={`Xóa hẳn ${habit.name}`}
          onClick={onDelete}
          className="relative -ml-3 grid size-10 flex-none place-items-center text-danger"
        >
          <Icon name="trash" size={18} />
        </button>
      )}
    </li>
  );
}
