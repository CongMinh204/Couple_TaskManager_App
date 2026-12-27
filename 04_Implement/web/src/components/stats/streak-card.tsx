"use client";

import Link from "next/link";
import { useCallback, useRef } from "react";
import { ChainDates, DayChain, type ChainHabit } from "@/components/habits/day-chain";
import { Flame } from "@/components/habits/flame";
import { streakDelay } from "@/components/habits/habit-card";
import { HabitRing } from "@/components/habits/habit-ring";
import { Icon } from "@/components/ui/icons";
import { Rolling } from "@/components/ui/rolling";
import { useHabits } from "@/hooks/use-habits";
import { Turn, useCards, useTurnsOnceSeen } from "@/hooks/use-motion";
import { setViewing } from "@/hooks/use-viewing";
import { useTexts } from "@/i18n/use-texts";
import type { HabitDto } from "@/server/dtos/habit";
import { PersonName } from "./person-name";
import type { Person } from "./stats-format";

const SHOWN = 5;

const CARD = {
  one: "rounded-[10px] border border-hairline bg-surface p-3 min-[880px]:px-4 min-[880px]:py-3.5 min-[1600px]:px-5 min-[1600px]:py-4",
  // A card of its own while the two do not fit beside each other.
  half: "max-[1239px]:rounded-[10px] max-[1239px]:border max-[1239px]:border-hairline max-[1239px]:bg-surface max-[1239px]:p-3 min-[880px]:max-[1239px]:px-4 min-[880px]:max-[1239px]:py-3.5 min-[1240px]:first:pr-4 min-[1240px]:last:border-l min-[1240px]:last:border-hairline min-[1240px]:last:pl-4 min-[1600px]:first:pr-6 min-[1600px]:last:pl-6",
};

/** A line of the card: what it is about, and its days, which are as many as there is room for. */
const line = "grid items-center gap-[9px] min-[880px]:gap-3";
const COLUMNS = {
  one: "grid-cols-[minmax(0,158px)_minmax(147px,1fr)] min-[600px]:grid-cols-[240px_minmax(0,1fr)] min-[880px]:grid-cols-[366px_minmax(0,1fr)] min-[1600px]:grid-cols-[394px_minmax(0,1fr)]",
  half: "grid-cols-[minmax(0,158px)_minmax(147px,1fr)] min-[600px]:grid-cols-[240px_minmax(0,1fr)] min-[880px]:grid-cols-[366px_minmax(0,1fr)] min-[1240px]:grid-cols-[minmax(0,266px)_minmax(161px,1fr)] min-[1600px]:grid-cols-[274px_minmax(0,1fr)]",
};

/** Fewer habits have higher rows on computers; five leave the charts more room in a window that is not large. */
const ROW = [, "min-[880px]:h-16", "min-[880px]:h-16", "min-[880px]:h-[58px]", "min-[880px]:h-[50px]"];
const FULL = {
  one: "min-[880px]:h-[42px] min-[1600px]:h-11",
  half: "min-[880px]:h-[42px] min-[1240px]:h-[38px] min-[1600px]:h-11",
};

function HabitRow({ habit, today, of, half, onOpen }: { habit: HabitDto; today: string; of: number; half: boolean; onOpen: () => void }) {
  const t = useTexts();
  const large = of < 4;
  const columns = half ? COLUMNS.half : COLUMNS.one;
  const high = ROW[of] ?? (half ? FULL.half : FULL.one);
  return (
    <li>
      <Link href={`/habits/${habit.id}`} onClick={onOpen} className={`h-11 ${line} ${columns} ${high}`}>
        <span
          className={`grid grid-cols-[38px_minmax(0,1fr)] items-center gap-x-[9px] min-[880px]:gap-x-3 ${
            large ? "min-[880px]:grid-cols-[48px_minmax(0,1fr)_70px]" : "min-[880px]:grid-cols-[40px_minmax(0,1fr)_70px]"
          }`}
        >
          <HabitRing
            habit={habit}
            today={today}
            className={`row-span-2 size-[38px] min-[880px]:row-span-1 ${
              large ? "min-[880px]:size-12" : `min-[880px]:size-10 ${half && of > 4 ? "min-[1240px]:max-[1599px]:size-9" : ""}`
            }`}
          />
          <span className="truncate text-[13px] font-semibold min-[880px]:text-[14px]">{habit.name}</span>
          <span className="col-start-2 flex items-center gap-1 text-[12px] whitespace-nowrap min-[880px]:col-start-3 min-[880px]:gap-1.5">
            <Flame streak={habit.currentStreak} done={habit.isDoneToday} className="h-[17px] min-[880px]:h-6" />
            <span>
              <b className="text-[15px] min-[880px]:text-[20px] min-[880px]:leading-none">
                <Rolling value={habit.currentStreak} delay={streakDelay(habit)} counts />
              </b>
              <span className="min-[880px]:sr-only"> {t.dates.dayWord(habit.currentStreak)}</span>
            </span>
          </span>
        </span>
        <DayChain habit={habit} today={today} className={`[--band:20px] ${large ? "min-[880px]:[--band:26px]" : "min-[880px]:[--band:22px]"}`} />
      </Link>
    </li>
  );
}

/** The habits that go on the longest. */
function HabitRows({ habits, today, half, onOpen }: { habits: HabitDto[]; today: string; half: boolean; onOpen: () => void }) {
  const list = useRef<HTMLUListElement>(null);
  const [seen, turn] = useTurnsOnceSeen();
  const ref = useCallback(
    (el: HTMLUListElement | null) => {
      list.current = el;
      return seen(el);
    },
    [seen],
  );
  const shown = habits.slice(0, SHOWN);
  useCards(list, shown.map((h) => h.id), "below", turn(0) < Infinity);
  return (
    <ul ref={ref} className="relative flex flex-col gap-1 empty:hidden min-[880px]:gap-0.5">
      {shown.map((h, i) => (
        <Turn key={h.id} value={turn(i)}>
          <HabitRow habit={h} today={today} of={habits.length} half={half} onOpen={onOpen} />
        </Turn>
      ))}
    </ul>
  );
}

/** The streaks of one person: days with a completed task (BR-32), then the habits that go on the longest. */
function Streaks({ person, ownerId, half }: { person: Person; ownerId?: string; half: boolean }) {
  const t = useTexts();
  const { who, stats } = person;
  const list = useHabits(ownerId);
  const habits = list.data?.habits.filter((h) => !h.isArchived).sort((a, b) => b.currentStreak - a.currentStreak);
  const [seen, turn] = useTurnsOnceSeen();
  const columns = half ? COLUMNS.half : COLUMNS.one;
  // Both open what belongs to this person, also from the comparison.
  const open = () => setViewing(who);
  const days: ChainHabit = {
    color: who === "me" ? "ink" : "accent-2",
    weekdays: [1, 2, 3, 4, 5, 6, 7],
    dailyTarget: 1,
    startDate: "",
    isDoneToday: stats.recentDays.includes(stats.today),
    currentStreak: stats.dayStreak,
    recentDays: stats.recentDays,
  };
  return (
    <section
      aria-label={half ? t.stats.streaksOf(person.name) : t.stats.streaks}
      className={`flex min-w-0 flex-col gap-2 ${half ? CARD.half : CARD.one}`}
    >
      <div className={`${line} items-end ${columns}`}>
        {half ? (
          <PersonName person={person} className="gap-1.5 text-[13px] font-semibold" />
        ) : (
          <h2 className="text-[13px] font-semibold text-ink-muted">{t.stats.streaks}</h2>
        )}
        <ChainDates today={stats.today} className="leading-[14px]" />
      </div>
      <div ref={seen} className={`${line} ${columns}`}>
        <Turn value={turn(0)}>
          <span className="flex min-w-0 items-center gap-2 min-[880px]:gap-[11px]">
            <Flame streak={stats.dayStreak} done={days.isDoneToday} className="h-9 min-[880px]:h-11 min-[1600px]:h-[52px]" />
            <span className="flex min-w-0 flex-col whitespace-nowrap">
              <span className="flex items-baseline gap-[5px]">
                <b className="text-[28px] leading-none tracking-[-0.02em] min-[880px]:text-[34px] min-[1600px]:text-[40px]">
                  <Rolling value={stats.dayStreak} delay={streakDelay(days)} counts />
                </b>
                <span className="text-[13px] font-semibold">
                  {t.dates.dayWord(stats.dayStreak)}
                  <span className="hidden min-[880px]:inline"> {t.stats.inARow}</span>
                </span>
              </span>
              <span className="text-[12px] text-ink-muted">{t.stats.withTasksDone}</span>
            </span>
          </span>
          <DayChain habit={days} today={stats.today} className="[--band:24px] min-[880px]:[--band:28px]" />
        </Turn>
      </div>
      <div className="flex flex-col gap-1 border-t border-hairline pt-1.5 min-[880px]:gap-0.5 min-[880px]:pt-2">
        {/* The room of a full list, so that the charts do not jump. */}
        {list.isPending && <div className={`h-[236px] min-[880px]:h-[218px] min-[1600px]:h-[228px] ${half ? "min-[1240px]:max-[1599px]:h-[198px]" : ""}`} />}
        {list.isError && (
          <p role="alert" className="py-3 text-[14px] text-danger">
            {t.habits.failed}
          </p>
        )}
        {habits?.length === 0 && (
          <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2 py-3 text-ink-muted">
            {t.habits.none}
            {who === "me" && (
              <Link
                href="/habits/new"
                onClick={open}
                data-changes="add"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-track px-3.5 text-[13px] font-semibold text-ink"
              >
                <Icon name="plus" size={16} />
                {t.habits.add}
              </Link>
            )}
          </div>
        )}
        {list.data && habits && <HabitRows habits={habits} today={list.data.today} half={half} onOpen={open} />}
        {habits && habits.length > SHOWN && (
          <Link
            href="/habits"
            onClick={open}
            className="flex items-center gap-1.5 self-start pt-1.5 pb-0.5 text-[13px] font-semibold text-ink-muted"
          >
            {t.stats.allHabits(habits.length)}
            <Icon name="chevron" size={14} />
          </Link>
        )}
      </div>
    </section>
  );
}

/** Who keeps going: one card, or two halves of it where both people are compared. */
export function StreakCard({ people, partnerId }: { people: Person[]; partnerId?: string }) {
  const streaks = people.map((p) => (
    <Streaks key={p.who} person={p} ownerId={p.who === "partner" ? partnerId : undefined} half={people.length > 1} />
  ));
  if (people.length === 1) return streaks;
  return (
    <div className="flex flex-col gap-3.5 min-[880px]:gap-4 min-[1240px]:grid min-[1240px]:grid-cols-2 min-[1240px]:gap-0 min-[1240px]:rounded-[10px] min-[1240px]:border min-[1240px]:border-hairline min-[1240px]:bg-surface min-[1240px]:px-4 min-[1240px]:py-3.5 min-[1600px]:px-5 min-[1600px]:py-4">
      {streaks}
    </div>
  );
}
