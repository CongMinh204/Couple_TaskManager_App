import { Icon } from "@/components/ui/icons";
import { isDue } from "@/lib/habits";
import type { HabitDto } from "@/server/dtos/habit";

/** The checks of today are counted: more than one is needed, and it is a day of the habit or has some already. */
export const isCounting = (habit: HabitDto, today: string) =>
  habit.dailyTarget > 1 && (habit.todayCount > 0 || isDue(habit, today));

/** What is said about today where there is no count. */
export const todayWords = (habit: HabitDto, today: string) =>
  habit.isDoneToday ? "Đã xong hôm nay" : isDue(habit, today) ? "Chưa xong hôm nay" : "Hôm nay nghỉ";

const button = "relative grid size-11 flex-none place-items-center rounded-xl transition-transform duration-[120ms] active:scale-95";
const outlined = "border-[1.5px] border-outline";

/** SC-09 field 3: adds a check. With a target of 1 it marks the day done and takes that back. */
export function CheckButton({ habit, disabled, onCheck }: { habit: HabitDto; disabled?: boolean; onCheck: (delta: number) => void }) {
  const { name, dailyTarget, todayCount } = habit;
  const once = dailyTarget === 1;
  const done = once && habit.isDoneToday;
  return (
    <button
      type="button"
      aria-label={once ? `Đã xong hôm nay: ${name}` : `Thêm một lần: ${name}`}
      aria-pressed={once ? done : undefined}
      disabled={disabled}
      onClick={() => onCheck(done ? -todayCount : 1)}
      className={`${button} disabled:pointer-events-none disabled:opacity-[.42] ${done ? "bg-ink text-paper" : outlined}`}
    >
      <Icon name={once ? "check" : "plus"} strokeWidth={done ? 2.2 : 1.8} />
    </button>
  );
}

/** SC-11: the checks of today under the days of the month. Here one that was too many can be taken back. */
export function TodayRow({ habit, today, onCheck }: { habit: HabitDto; today: string; onCheck: (delta: number) => void }) {
  const { name, dailyTarget, todayCount, unit, isDoneToday } = habit;
  return (
    <div className="flex items-center gap-2 border-t border-hairline pt-2.5">
      <p aria-live="polite" className="min-w-0 flex-1 text-[13px] font-semibold wrap-break-word text-ink-muted">
        {isCounting(habit, today) ? (
          <>
            Hôm nay{" "}
            <b className="ml-1.5 text-[15px] text-ink">
              {todayCount}/{dailyTarget}
            </b>{" "}
            {unit}
          </>
        ) : (
          <span className={isDoneToday ? "text-ink" : ""}>{todayWords(habit, today)}</span>
        )}
      </p>
      {dailyTarget > 1 && (
        <button
          type="button"
          aria-label={`Bớt một lần: ${name}`}
          disabled={todayCount === 0}
          onClick={() => onCheck(-1)}
          className={`${button} ${outlined} disabled:pointer-events-none disabled:opacity-[.42]`}
        >
          <Icon name="minus" />
        </button>
      )}
      <CheckButton habit={habit} onCheck={onCheck} />
    </div>
  );
}
