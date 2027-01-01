import Link from "next/link";
import { useRef } from "react";
import { Icon } from "@/components/ui/icons";
import { Rolling } from "@/components/ui/rolling";
import { useLeave } from "@/hooks/use-motion";
import { useTexts } from "@/i18n/use-texts";
import type { HabitDto } from "@/server/dtos/habit";
import { ChainDates, DayChain } from "./day-chain";
import { Flame } from "./flame";
import { HabitPicture, HabitRing } from "./habit-ring";
import { CheckButton, TodayWords } from "./habit-today";

const card = "relative rounded-xl border border-hairline bg-surface";
/** The name opens the habit from anywhere on its card, except the buttons (`relative`). */
const name = "font-medium wrap-break-word after:absolute after:inset-0 after:rounded-xl";

/**
 * Windows with room for a habit in one row: ring, name, streak, days and button. The partner's have no button, and a
 * longer name. The dates over the list stand in the same columns.
 */
export const habitRow = (readOnly: boolean) =>
  `min-[1180px]:grid min-[1180px]:gap-x-4 min-[1180px]:border-x min-[1180px]:px-4 wide:gap-x-5 wide:px-5 ${
    readOnly
      ? "min-[1180px]:grid-cols-[60px_248px_148px_minmax(0,1fr)] wide:grid-cols-[72px_296px_176px_minmax(0,1fr)]"
      : "min-[1180px]:grid-cols-[60px_188px_148px_minmax(0,1fr)_44px] wide:grid-cols-[72px_228px_176px_minmax(0,1fr)_48px]"
  }`;

/** The number of a streak follows the bar that slides to today, and is quicker to go back. */
export const streakDelay = ({ isDoneToday }: Pick<HabitDto, "isDoneToday">) => (isDoneToday ? 420 : 140);

function Streak({ habit }: { habit: HabitDto }) {
  const t = useTexts();
  const { currentStreak, longestStreak, isDoneToday } = habit;
  return (
    <p className="flex items-center gap-2">
      <Flame streak={currentStreak} done={isDoneToday} className="h-9 min-[1180px]:h-11 wide:h-14" />
      <span className="flex flex-col gap-0.5 whitespace-nowrap">
        <span className="flex items-baseline gap-2">
          <span className="sr-only">{t.habits.streak}</span>
          <b className="text-2xl leading-none wide:text-3xl">
            <Rolling value={currentStreak} delay={streakDelay(habit)} counts />
          </b>
          <span className="text-sm font-medium">{t.dates.dayWord(currentStreak)}</span>
        </span>
        <span className="text-xs text-ink-muted">
          {longestStreak ? t.habits.longest(longestStreak, <Rolling value={longestStreak} delay={streakDelay(habit)} />) : t.habits.noStreak}
        </span>
      </span>
    </p>
  );
}

/** SC-09 fields 2 and 3. Without `onCheck` there is no button; before the start date it cannot be pressed. */
export function HabitCard({ habit, today, onCheck }: { habit: HabitDto; today: string; onCheck?: (delta: number) => void }) {
  const started = habit.startDate <= today;
  const ref = useRef<HTMLLIElement>(null);
  useLeave(ref, "scale(0.96)");
  return (
    <li
      ref={ref}
      className={`${card} flex flex-col gap-2 px-3 py-3 min-[1180px]:max-h-[132px] min-[1180px]:min-h-[84px] min-[1180px]:flex-1 min-[1180px]:items-center min-[1180px]:py-2 wide:max-h-40 ${habitRow(!onCheck)}`}
    >
      {/* Two lines on phones; there `contents` makes them parts of the row. */}
      <div className="flex items-center gap-3 min-[1180px]:contents">
        <HabitRing habit={habit} today={today} className="size-13 min-[1180px]:size-15 wide:size-18" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Link href={`/habits/${habit.id}`} title={habit.name} className={`${name} min-[1180px]:line-clamp-2`}>
            {habit.name}
          </Link>
          <p className="text-xs wrap-break-word text-ink-muted min-[1180px]:truncate wide:text-sm">
            <TodayWords habit={habit} today={today} />
          </p>
        </div>
        {onCheck && (
          <CheckButton
            habit={habit}
            disabled={!started}
            onCheck={onCheck}
            className="size-11 min-[1180px]:order-last min-[1180px]:col-start-5 wide:size-12"
          />
        )}
      </div>
      {started && (
        <div className="grid grid-cols-[minmax(136px,auto)_minmax(0,1fr)] items-center gap-3 min-[1180px]:contents">
          <Streak habit={habit} />
          <div className="flex flex-col gap-1">
            <ChainDates today={today} className="min-[1180px]:hidden" />
            <DayChain habit={habit} today={today} className="[--band:24px] min-[1180px]:[--band:28px] wide:[--band:32px]" />
          </div>
        </div>
      )}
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
  const t = useTexts();
  const ref = useRef<HTMLLIElement>(null);
  useLeave(ref, "scale(0.96)");
  return (
    <li ref={ref} className={`${card} flex items-center gap-3 p-3 ${onDelete ? "pr-0" : ""}`}>
      <HabitPicture icon={habit.icon} color={habit.color} className="size-11" />
      <Link href={`/habits/${habit.id}`} className={`min-w-0 flex-1 ${name}`}>
        {habit.name}
      </Link>
      {onRestore && (
        <button
          type="button"
          aria-label={t.habits.restoreOf(habit.name)}
          disabled={busy}
          onClick={onRestore}
          data-changes=""
          className="relative h-9 flex-none rounded-lg bg-track px-3 text-sm font-medium whitespace-nowrap disabled:opacity-50"
        >
          {t.habits.restore}
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          aria-label={t.habits.deleteForeverOf(habit.name)}
          onClick={onDelete}
          data-changes=""
          className="relative -ml-3 grid size-10 flex-none place-items-center text-danger"
        >
          <Icon name="trash" />
        </button>
      )}
    </li>
  );
}
