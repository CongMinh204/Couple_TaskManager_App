"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Flame } from "@/components/habits/flame";
import { HabitRing } from "@/components/habits/habit-ring";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icons";
import { useSession } from "@/hooks/use-account";
import { useClock } from "@/hooks/use-clock";
import { useHabits } from "@/hooks/use-habits";
import { useTaskGroups } from "@/hooks/use-tasks";
import { useFocusHistory, usePartnerSession } from "@/hooks/use-timer";
import { dayBlocks, hourRange, minuteOfDay, taskDay } from "@/lib/calendar";
import { isDue } from "@/lib/habits";
import { localDate, sortTasks } from "@/lib/task-groups";
import { countdownText, focusTotals } from "@/lib/timer";
import type { PartnerDto } from "@/server/dtos/session";
import type { TaskDto, TaskGroupsDto } from "@/server/dtos/task";
import { clock, focusLabel, timeRange } from "./task-format";
import { TaskLink } from "./task-link";

const heading = "text-[13px] font-semibold text-ink-muted";

/** The part of a session that is left, as on the timer tab but small. */
function SmallRing({ part, children, paused }: { part: number; children: ReactNode; paused: boolean }) {
  const circle = { cx: 38, cy: 38, r: 34, pathLength: 1 };
  return (
    <span className="relative grid size-[76px] flex-none place-items-center">
      <svg viewBox="0 0 76 76" fill="none" strokeWidth={6} aria-hidden="true" className={`absolute inset-0 size-full -rotate-90 ${paused ? "opacity-50" : ""}`}>
        <circle {...circle} className="stroke-track" />
        <circle {...circle} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - part} className="stroke-ink" />
      </svg>
      <span role="timer" className="relative text-[18px] font-semibold tracking-[-0.02em]">
        {children}
      </span>
    </span>
  );
}

/** What they are doing now, and how long they have focused today. */
function Now({ partner, today, timeZone }: { partner: PartnerDto; today: string; timeZone: string }) {
  const { session, left, isKnown, isError } = usePartnerSession(partner.id);
  const history = useFocusHistory({ ownerId: partner.id, period: "day", date: today }).data;
  const { minutes, count } = focusTotals(history?.sessions ?? []);
  const paused = !!session?.pausedAt;
  const total = !history
    ? "\u00a0"
    : count
      ? `Đã xong ${count} phiên · ${focusLabel(minutes * 60)}`
      : session
        ? "Phiên đầu tiên hôm nay"
        : "Hôm nay chưa có phiên tập trung nào";
  if (!isKnown && isError)
    return (
      <p role="alert" className="text-[13px] text-danger">
        Không tải được phiên đang chạy.
      </p>
    );
  return (
    <section aria-label={`${partner.displayName} đang làm gì`} className="flex min-h-[70px] items-center gap-3.5 rounded-[10px] border border-hairline bg-paper p-3.5">
      {!isKnown ? null : session ? (
        <>
          <SmallRing part={left / (session.minutes * 60_000)} paused={paused}>
            {countdownText(left)}
          </SmallRing>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex items-center gap-1.5 text-[12px] text-ink-muted">
              <span className={`size-2 flex-none rounded-full ${paused ? "bg-ink-muted" : "bg-accent"}`} />
              {paused ? "Đang tạm dừng" : `Đang tập trung đến ${clock(session.endsAt, timeZone)}`}
            </span>
            <b className="line-clamp-2 leading-[1.3] font-semibold">{session.isPrivate ? "Việc riêng tư" : (session.task?.title ?? "Không gắn việc")}</b>
            <span className="text-[12px] text-ink-muted">{total}</span>
          </div>
        </>
      ) : (
        <>
          <span className="grid size-10 flex-none place-items-center rounded-[10px] bg-track text-ink-muted">
            <Icon name="timer" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="block text-[14px] leading-[1.35] font-medium">Không thấy {partner.displayName} trong phiên nào</span>
            <span className="text-[12px] text-ink-muted">{total}</span>
          </div>
        </>
      )}
    </section>
  );
}

/** An hour is at least as high as a line of words, so each block counts as an hour or more: none lies on another. */
const HOUR_PX = 18;
const FILL = {
  me: "border-ink bg-[color-mix(in_srgb,var(--ink)_15%,var(--paper))]",
  partner: "border-accent-2 bg-[color-mix(in_srgb,var(--accent-2)_36%,var(--paper))]",
};
type Lane = { who: "me" | "partner"; name: string; tasks: TaskDto[]; picture: ReactNode };

/** The day of both, hour by hour side by side: when each has something to do, and when neither has. */
function TwoDays({ lanes, isKnown, today, minute, timeZone }: { lanes: Lane[]; isKnown: boolean; today: string; minute: number; timeZone: string }) {
  const blocks = lanes.map(({ tasks }) => dayBlocks(tasks, today, timeZone, 60));
  const { fromHour, toHour } = hourRange(blocks.flat(), 8, 22);
  const at = (min: number) => `${(100 * (min - 60 * fromHour)) / (60 * (toHour - fromHour))}%`;
  const hours = Array.from({ length: Math.floor((toHour - fromHour) / 2) + 1 }, (_, i) => fromHour + 2 * i);
  const isDone = (t: TaskDto) => Number(t.status === "done");
  const allDay = lanes.map(({ tasks }) => sortTasks(tasks.filter((t) => t.isAllDay), "priority").sort((a, b) => isDone(a) - isDone(b)));
  const describe = (t: TaskDto) => `${t.title}, ${timeRange(t, timeZone)}${t.status === "done" ? ", đã xong" : ""}`;
  const columns = "grid grid-cols-[36px_minmax(0,1fr)_minmax(0,1fr)] gap-x-2";
  const block = "overflow-hidden rounded-md border-l-[3px] px-1.5 text-[11.5px] leading-[1.3] font-semibold text-ellipsis whitespace-nowrap";
  const faded = (t: TaskDto) => (t.status === "done" ? "line-through opacity-60" : "");
  const showsNow = minute >= 60 * fromHour && minute <= 60 * toHour;

  return (
    <section aria-labelledby="two-days" className="flex flex-1 flex-col gap-2">
      <h3 id="two-days" className={heading}>
        Hôm nay của hai đứa
      </h3>
      <div className={`${columns} mt-1.5`}>
        <span />
        {lanes.map(({ who, name, picture }) => (
          <span key={who} className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold">
            {picture}
            <span className="truncate">{name}</span>
          </span>
        ))}
      </div>
      {allDay.some((list) => list.length > 0) && (
        <div className={columns}>
          <span className="py-[3px] text-[10px] leading-[1.5] tracking-[-0.02em] whitespace-nowrap text-ink-muted">Cả ngày</span>
          {allDay.map((list, i) => (
            <span key={lanes[i].who} className="flex min-w-0 flex-col gap-0.5">
              {list.slice(0, 2).map((t) => (
                <TaskLink key={t.id} id={t.id} aria-label={describe(t)} title={t.title} className={`${block} py-[3px] ${FILL[lanes[i].who]} ${faded(t)}`}>
                  {t.title}
                </TaskLink>
              ))}
              {list.length > 2 && <span className="px-1.5 text-[11px] text-ink-muted">và {list.length - 2} việc nữa</span>}
            </span>
          ))}
        </div>
      )}
      <div className={`relative flex-1 ${columns} mt-1.5 mb-2`} style={{ minHeight: HOUR_PX * (toHour - fromHour) }}>
        {hours.map((h) => (
          <span key={h} style={{ top: at(60 * h) }} className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2 text-[11px] text-ink-muted">
            <span className="w-7 text-right">{String(h).padStart(2, "0")}</span>
            <span className="h-px flex-1 bg-hairline" />
          </span>
        ))}
        <span />
        {isKnown && !blocks.flat().length && (
          <span className="absolute inset-0 left-9 grid place-items-center text-[13px] text-ink-muted">
            <span className="bg-surface px-2">Chưa ai có việc theo giờ</span>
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
                className={`absolute flex min-h-[18px] flex-col justify-center ${block} ${FILL[lanes[i].who]} ${faded(task)}`}
              >
                <span className="truncate">{task.title}</span>
              </TaskLink>
            ))}
          </span>
        ))}
        {showsNow && (
          <span aria-hidden="true" style={{ top: at(minute) }} className="pointer-events-none absolute right-0 left-9 h-0.5 -translate-y-1/2 bg-danger">
            <span className="absolute -top-[3px] -left-1 size-2 rounded-full bg-danger" />
          </span>
        )}
      </div>
    </section>
  );
}

/** Their habits of today: the ring with the checks, and the streak. */
function Habits({ ownerId }: { ownerId: string }) {
  const { data } = useHabits(ownerId);
  const asked = data?.habits.filter((h) => !h.isArchived && (h.todayCount > 0 || (h.startDate <= data.today && isDue(h, data.today)))) ?? [];
  if (!data || !asked.length) return null;
  return (
    <section aria-labelledby="their-habits" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h3 id="their-habits" className={heading}>
          Thói quen hôm nay
        </h3>
        <span className="text-[12px] text-ink-muted">
          <b className="font-semibold text-ink">{asked.filter((h) => h.isDoneToday).length}</b>/{asked.length} xong
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-2">
        {asked.map((h) => (
          <li key={h.id} className="relative flex min-w-0 items-center gap-2.5 rounded-[10px] border border-hairline bg-paper p-2">
            <HabitRing habit={h} today={data.today} className="size-10" />
            <span className="min-w-0 flex-1">
              <Link href={`/habits/${h.id}`} title={h.name} className="block truncate text-[13px] font-semibold after:absolute after:inset-0 after:rounded-[10px]">
                {h.name}
              </Link>
              <span className="flex items-center gap-1 text-[12px] text-ink-muted">
                <Flame streak={h.currentStreak} done={h.isDoneToday} className="h-4" />
                <b className="font-semibold text-ink">{h.currentStreak}</b> ngày
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const ofDay = (groups: TaskGroupsDto | undefined, day: string, timeZone: string) =>
  groups ? [...groups.overdue, ...groups.today, ...groups.upcoming].filter((t) => taskDay(t, timeZone) === day) : [];

/**
 * The partner's day beside their tasks on wide screens, where the user's own tasks have their details: the session they
 * are in, the day of both by hour, and their habits. Nothing here can be changed.
 */
export function PartnerDay({ partner }: { partner: PartnerDto }) {
  const me = useSession().data;
  const now = new Date(useClock());
  // Without the label that the list may be filtered by.
  const mine = useTaskGroups({}).data;
  const theirs = useTaskGroups({ ownerId: partner.id }).data;
  if (!me) return null;
  const { timeZone } = me;
  const today = localDate(now, timeZone);
  const lanes: Lane[] = [
    { who: "me", name: "Tôi", tasks: ofDay(mine, today, timeZone), picture: <Avatar name={me.displayName} src={me.avatarUrl} size={22} /> },
    { who: "partner", name: partner.displayName, tasks: ofDay(theirs, today, timeZone), picture: <Avatar name={partner.ownName} src={partner.avatarUrl} size={22} partner /> },
  ];
  return (
    <aside
      aria-label={`Ngày của ${partner.displayName}`}
      className="sticky top-0 flex h-dvh w-[360px] flex-none flex-col gap-4 overflow-y-auto border-l border-hairline bg-surface px-6 pt-7 pb-6 wide:w-[clamp(360px,27vw,480px)]"
    >
      <div>
        <h2 className="text-[20px] leading-[1.25] font-bold tracking-[-0.01em]">Ngày của {partner.displayName}</h2>
        <p className="flex items-center gap-1.5 text-[12px] text-ink-muted">
          <Icon name="eye" size={14} />
          Chỉ xem · giờ đã đổi sang múi giờ của bạn
        </p>
      </div>
      <Now partner={partner} today={today} timeZone={timeZone} />
      <TwoDays lanes={lanes} isKnown={!!mine && !!theirs} today={today} minute={minuteOfDay(now, timeZone)} timeZone={timeZone} />
      <Habits ownerId={partner.id} />
    </aside>
  );
}
