"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Flame } from "@/components/habits/flame";
import { HabitRing } from "@/components/habits/habit-ring";
import { SmallRing } from "@/components/timer/rings";
import { Avatar } from "@/components/ui/avatar";
import { Digits } from "@/components/ui/digits";
import { Icon } from "@/components/ui/icons";
import { useSession } from "@/hooks/use-account";
import { useClock } from "@/hooks/use-clock";
import { useHabits } from "@/hooks/use-habits";
import { useTaskGroups } from "@/hooks/use-tasks";
import { useFocusHistory, usePartnerSession } from "@/hooks/use-timer";
import { useTexts } from "@/i18n/use-texts";
import { dayBlocks, hourRange, minuteOfDay, taskDay } from "@/lib/calendar";
import { isDue } from "@/lib/habits";
import { localDate, sortTasks } from "@/lib/task-groups";
import { countdownText, focusTotals } from "@/lib/timer";
import type { PartnerDto } from "@/server/dtos/session";
import type { TaskDto, TaskGroupsDto } from "@/server/dtos/task";
import { clock, timeRange } from "./task-format";
import { TaskLink } from "./task-link";

const heading = "text-sm text-ink-muted";

/** What they are doing now, and how long they have focused today. */
function Now({ partner, today, timeZone }: { partner: PartnerDto; today: string; timeZone: string }) {
  const t = useTexts();
  const { session, left, isKnown, isError } = usePartnerSession(partner.id);
  const history = useFocusHistory({ ownerId: partner.id, period: "day", date: today }).data;
  const { minutes, count } = focusTotals(history?.sessions ?? []);
  const paused = !!session?.pausedAt;
  const total = !history
    ? "\u00a0"
    : count
      ? t.couple.sessionsDone(count, t.time.long(minutes))
      : session
        ? t.couple.firstSession
        : t.couple.noFocusToday;
  if (!isKnown && isError)
    return (
      <p role="alert" className="text-sm text-danger">
        {t.couple.sessionFailed}
      </p>
    );
  return (
    <section aria-label={t.couple.whatNow(partner.displayName)} className="flex min-h-18 items-center gap-3 rounded-xl border border-hairline bg-paper p-4">
      {!isKnown ? null : session ? (
        <>
          <SmallRing part={left / (session.minutes * 60_000)} paused={paused}>
            <Digits>{countdownText(left)}</Digits>
          </SmallRing>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex items-center gap-2 text-xs text-ink-muted">
              <span className={`size-2 flex-none rounded-full ${paused ? "bg-ink-muted" : "bg-accent"}`} />
              {paused ? t.timer.paused : t.timer.focusingUntil(clock(session.endsAt, timeZone))}
            </span>
            <b className="line-clamp-2 font-medium">{session.isPrivate ? t.couple.privateTask : (session.task?.title ?? t.timer.noTask)}</b>
            <span className="text-xs text-ink-muted">{total}</span>
          </div>
        </>
      ) : (
        <>
          <span className="grid size-10 flex-none place-items-center rounded-lg bg-track text-ink-muted">
            <Icon name="timer" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="block text-base font-medium">{t.couple.noSession(partner.displayName)}</span>
            <span className="text-xs text-ink-muted">{total}</span>
          </div>
        </>
      )}
    </section>
  );
}

/** An hour is at least as high as a line of words, so each block counts as an hour or more: none lies on another. */
const HOUR_PX = 18;
const FILL = {
  me: "bg-[color-mix(in_srgb,var(--ink)_15%,var(--paper))]",
  partner: "bg-[color-mix(in_srgb,var(--accent-2)_36%,var(--paper))]",
};
type Lane = { who: "me" | "partner"; name: string; tasks: TaskDto[]; picture: ReactNode };

/** The day of both, hour by hour side by side: when each has something to do, and when neither has. */
function TwoDays({ lanes, isKnown, today, minute, timeZone }: { lanes: Lane[]; isKnown: boolean; today: string; minute: number; timeZone: string }) {
  const t = useTexts();
  const blocks = lanes.map(({ tasks }) => dayBlocks(tasks, today, timeZone, 60));
  const { fromHour, toHour } = hourRange(blocks.flat(), 8, 22);
  const at = (min: number) => `${(100 * (min - 60 * fromHour)) / (60 * (toHour - fromHour))}%`;
  const hours = Array.from({ length: Math.floor((toHour - fromHour) / 2) + 1 }, (_, i) => fromHour + 2 * i);
  const isDone = (task: TaskDto) => Number(task.status === "done");
  const allDay = lanes.map(({ tasks }) => sortTasks(tasks.filter((task) => task.isAllDay), "priority").sort((a, b) => isDone(a) - isDone(b)));
  const describe = (task: TaskDto) => t.tasks.spoken(task.title, timeRange(t, task, timeZone), task.status === "done");
  const columns = "grid grid-cols-[48px_minmax(0,1fr)_minmax(0,1fr)] gap-x-2";
  const block = "overflow-hidden rounded-md px-2 text-xs font-medium text-ellipsis whitespace-nowrap";
  const faded = (task: TaskDto) => (task.status === "done" ? "line-through opacity-60" : "");
  const showsNow = minute >= 60 * fromHour && minute <= 60 * toHour;

  return (
    <section aria-labelledby="two-days" className="flex flex-1 flex-col gap-2">
      <h3 id="two-days" className={heading}>
        {t.couple.today}
      </h3>
      <div className={`${columns} mt-1`}>
        <span />
        {lanes.map(({ who, name, picture }) => (
          <span key={who} className="flex min-w-0 items-center gap-2 text-sm font-medium">
            {picture}
            <span className="truncate">{name}</span>
          </span>
        ))}
      </div>
      {allDay.some((list) => list.length > 0) && (
        <div className={columns}>
          <span className="-mr-1 py-1 text-xs text-ink-faint">{t.calendar.allDay}</span>
          {allDay.map((list, i) => (
            <span key={lanes[i].who} className="flex min-w-0 flex-col gap-0.5">
              {list.slice(0, 2).map((task) => (
                <TaskLink key={task.id} id={task.id} aria-label={describe(task)} title={task.title} className={`${block} py-1 ${FILL[lanes[i].who]} ${faded(task)}`}>
                  {task.title}
                </TaskLink>
              ))}
              {list.length > 2 && <span className="px-2 text-xs text-ink-muted">{t.couple.andMore(list.length - 2)}</span>}
            </span>
          ))}
        </div>
      )}
      <div className={`relative flex-1 ${columns} mt-2 mb-2`} style={{ minHeight: HOUR_PX * (toHour - fromHour) }}>
        {hours.map((h) => (
          <span key={h} style={{ top: at(60 * h) }} className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2 text-xs text-ink-faint">
            <span className="w-10 text-right">{String(h).padStart(2, "0")}</span>
            <span className="h-px flex-1 bg-hairline" />
          </span>
        ))}
        <span />
        {isKnown && !blocks.flat().length && (
          <span className="absolute inset-0 left-12 grid place-items-center text-sm text-ink-muted">
            <span className="bg-surface px-2">{t.couple.noTimes}</span>
          </span>
        )}
        {blocks.map((list, i) => (
          <span key={lanes[i].who} className="relative">
            {list.map(({ task, startMin, endMin, lane, lanes: many }) => (
              <TaskLink
                key={task.id}
                id={task.id}
                aria-label={describe(task)}
                title={describe(task)}
                style={{ top: `min(${at(startMin)}, 100% - 18px)`, height: `calc(${(100 * (endMin - startMin)) / (60 * (toHour - fromHour))}% - 2px)`, left: `${(100 * lane) / many}%`, width: `calc(${100 / many}% - ${many > 1 ? 1 : 0}px)` }}
                className={`absolute flex min-h-5 flex-col justify-center ${block} ${FILL[lanes[i].who]} ${faded(task)}`}
              >
                <span className="truncate">{task.title}</span>
              </TaskLink>
            ))}
          </span>
        ))}
        {showsNow && (
          <span aria-hidden="true" style={{ top: at(minute) }} className="pointer-events-none absolute right-0 left-12 h-0.5 -translate-y-1/2 bg-danger">
            <span className="absolute -top-[3px] -left-1 size-2 rounded-full bg-danger" />
          </span>
        )}
      </div>
    </section>
  );
}

/** Their habits of today: the ring with the checks, and the streak. */
function Habits({ ownerId }: { ownerId: string }) {
  const t = useTexts();
  const { data } = useHabits(ownerId);
  const asked = data?.habits.filter((h) => !h.isArchived && (h.todayCount > 0 || (h.startDate <= data.today && isDue(h, data.today)))) ?? [];
  if (!data || !asked.length) return null;
  return (
    <section aria-labelledby="their-habits" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h3 id="their-habits" className={heading}>
          {t.couple.habitsToday}
        </h3>
        <span className="text-xs text-ink-muted">
          <b className="font-medium text-ink">{asked.filter((h) => h.isDoneToday).length}</b>/{asked.length} {t.couple.habitsDone}
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-2">
        {asked.map((h) => (
          <li key={h.id} className="relative flex min-w-0 items-center gap-3 rounded-xl border border-hairline bg-paper p-2">
            <HabitRing habit={h} today={data.today} className="size-10" />
            <span className="min-w-0 flex-1">
              <Link href={`/habits/${h.id}`} title={h.name} className="block truncate text-sm font-medium after:absolute after:inset-0 after:rounded-xl">
                {h.name}
              </Link>
              <span className="flex items-center gap-1 text-xs text-ink-muted">
                <Flame streak={h.currentStreak} done={h.isDoneToday} className="h-4" />
                <b className="font-medium text-ink">{h.currentStreak}</b> {t.dates.dayWord(h.currentStreak)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const ofDay = (groups: TaskGroupsDto | undefined, day: string, timeZone: string) =>
  groups ? [...groups.overdue, ...groups.today, ...groups.upcoming].filter((task) => taskDay(task, timeZone) === day) : [];

/**
 * The partner's day beside their tasks on wide screens, where the user's own tasks have their details: the session they
 * are in, the day of both by hour, and their habits. Nothing here can be changed.
 */
export function PartnerDay({ partner }: { partner: PartnerDto }) {
  const t = useTexts();
  const me = useSession().data;
  const now = new Date(useClock());
  // Without the label that the list may be filtered by.
  const mine = useTaskGroups({}).data;
  const theirs = useTaskGroups({ ownerId: partner.id }).data;
  if (!me) return null;
  const { timeZone } = me;
  const today = localDate(now, timeZone);
  const lanes: Lane[] = [
    { who: "me", name: t.couple.me, tasks: ofDay(mine, today, timeZone), picture: <Avatar name={me.displayName} src={me.avatarUrl} size={20} /> },
    { who: "partner", name: partner.displayName, tasks: ofDay(theirs, today, timeZone), picture: <Avatar name={partner.ownName} src={partner.avatarUrl} size={20} partner /> },
  ];
  return (
    <aside
      aria-label={t.couple.dayOf(partner.displayName)}
      className="sticky top-(--banner) flex h-(--screen) w-[360px] flex-none flex-col gap-4 overflow-y-auto border-l border-hairline bg-surface px-6 pt-6 pb-6 *:rise wide:w-[clamp(360px,27vw,480px)]"
    >
      <div>
        <h2 className="text-lg font-medium">{t.couple.dayOf(partner.displayName)}</h2>
        <p className="flex items-center gap-2 text-xs text-ink-muted">
          <Icon name="eye" size={16} />
          {t.couple.readOnly}
        </p>
      </div>
      <Now partner={partner} today={today} timeZone={timeZone} />
      <TwoDays lanes={lanes} isKnown={!!mine && !!theirs} today={today} minute={minuteOfDay(now, timeZone)} timeZone={timeZone} />
      <Habits ownerId={partner.id} />
    </aside>
  );
}
