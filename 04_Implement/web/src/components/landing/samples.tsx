"use client";

import type { ReactNode } from "react";
import { ChainDates, DayChain } from "@/components/habits/day-chain";
import { Flame } from "@/components/habits/flame";
import { HabitRing } from "@/components/habits/habit-ring";
import { Lights } from "@/components/noel/ornaments";
import { CheckMark, LabelTag, PriorityChip } from "@/components/tasks/task-bits";
import { SmallRing } from "@/components/timer/rings";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icons";
import { Note } from "@/components/ui/note";
import { SwitchMark } from "@/components/ui/switch";
import { Turn, useTurnsOnceSeen } from "@/hooks/use-motion";
import { addDays, weekdayHeaders } from "@/lib/calendar";
import type { HabitDto } from "@/server/dtos/habit";
import type { Priority } from "@/server/dtos/task";

/* Parts of the app with an example in them, a Saturday of An in Việt Nam and Linh in Tokyo. They look like the parts that
   show real data, which would ask the server for it: nobody is signed in here. */

const TODAY = "2026-12-26";

// The tasks of An, on both phones ----------------------------------------------

interface Task {
  title: string;
  priority: Priority;
  done?: boolean;
  /** Where An is, and where Linh is. */
  times: [an: string, linh: string];
  label?: { name: string; color: string };
}
const TASKS = {
  run: { title: "Chạy bộ 5 km", priority: "low", done: true, times: ["06:00", "08:00"] },
  market: { title: "Đi chợ mua đồ ăn tối", priority: "medium", done: true, times: ["08:00", "10:00"] },
  gift: { title: "Mua quà cho Linh", priority: "medium", times: ["12:00", "14:00"] },
  exam: { title: "Ôn thi cuối kỳ", priority: "high", times: ["19:30–21:00", "21:30–23:00"], label: { name: "Học", color: "accent" } },
} satisfies Record<string, Task>;

function Row({ task, theirs, locked = false, className = "" }: { task: Task; theirs: boolean; locked?: boolean; className?: string }) {
  const { title, priority, done = false, times, label } = task;
  return (
    <li className={`flex items-start gap-2.5 px-1 py-2.5 ${className}`}>
      {!theirs && (
        <span className="mt-px">
          <CheckMark checked={done} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <span className={`leading-[1.35] font-medium ${done ? "text-ink-muted line-through" : ""}`}>
          {title}
          {locked && (
            <span className="ml-1 inline-flex align-[-2px] text-ink-muted" role="img" aria-label="Riêng tư">
              <Icon name="lock" size={14} />
            </span>
          )}
        </span>
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
          <PriorityChip priority={priority} />
          <span>{times[Number(theirs)]}</span>
          {label && <LabelTag label={{ id: label.name, ...label }} />}
          {theirs && done && <span>Đã xong</span>}
        </span>
      </span>
    </li>
  );
}

/** "Của tôi / Của Linh", on one of the two. */
export function SamplePill({ me, partner, theirs = false }: { me: string; partner: string; theirs?: boolean }) {
  const side = (on: boolean) =>
    `flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 py-[7px] text-[13px] font-semibold ${
      on ? "bg-paper text-ink shadow-[0_1px_3px_color-mix(in_srgb,var(--shade)_18%,transparent)]" : "text-ink-muted"
    }`;
  return (
    <div className="flex rounded-full bg-track p-[3px]">
      <span className={side(!theirs)}>
        <Avatar name={me} size={22} />
        Của tôi
      </span>
      <span className={side(theirs)}>
        <Avatar name={partner} size={22} partner />
        Của {partner}
      </span>
    </div>
  );
}

function Device({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <div
      className={`relative flex min-w-0 flex-col gap-3 rounded-[18px] border border-outline bg-paper px-3.5 pt-3.5 pb-3 min-[880px]:gap-3.5 min-[880px]:px-[18px] min-[880px]:pt-[18px] min-[880px]:pb-4 ${className}`}
    >
      <b className="text-[14px] min-[880px]:text-[15px]">{title}</b>
      {children}
    </div>
  );
}
const list = "divide-y divide-hairline border-y border-hairline";
/** There is less room on phones. */
const roomy = "max-[880px]:hidden";

/**
 * An's list as both have it. The gift stays hidden from Linh while it `isPrivate`, and this can be switched here.
 * `className` has the place of the two next to or under each other.
 */
export function TwoDevices({ isPrivate, onChange, className }: { isPrivate: boolean; onChange: (isPrivate: boolean) => void; className: string }) {
  return (
    <div className={className}>
      <Device title="Máy của An" className="max-[880px]:mr-[26px]">
        <SamplePill me="An" partner="Linh" />
        <div className={`flex items-center gap-3 ${roomy}`}>
          <span className="text-[22px] font-bold">
            2<span className="text-[14px] font-medium text-ink-muted">/4 việc</span>
          </span>
          <Lights done={2} total={4} />
        </div>
        <ul className={list}>
          <Row task={TASKS.run} theirs={false} className={roomy} />
          <Row task={TASKS.market} theirs={false} className={roomy} />
          <Row task={TASKS.gift} theirs={false} locked={isPrivate} />
          <Row task={TASKS.exam} theirs={false} />
        </ul>
        {/* All of the row is the switch: easy to hit with a thumb. */}
        <button
          type="button"
          role="switch"
          aria-checked={isPrivate}
          aria-label="Riêng tư"
          onClick={() => onChange(!isPrivate)}
          className="flex min-h-14 w-full items-center gap-3 rounded-[10px] border border-hairline bg-surface px-3 py-2.5 text-left transition-transform duration-[120ms] ease-(--ease) active:scale-[0.98]"
        >
          <Icon name="lock" className="flex-none text-ink-muted" />
          <span className="min-w-0 flex-1">
            Riêng tư
            <span className="block text-[12px] leading-[1.4] text-balance text-ink-muted">Người ấy sẽ không thấy việc này</span>
          </span>
          <SwitchMark checked={isPrivate} />
        </button>
      </Device>
      <Device title="Máy của Linh, đang ở Tokyo" className="max-[880px]:ml-[26px]">
        <SamplePill me="Linh" partner="An" theirs />
        <Note icon="eye" className={roomy}>
          Chỉ xem · giờ đã đổi sang múi giờ của bạn
        </Note>
        <ul className={list}>
          <Row task={TASKS.run} theirs className={roomy} />
          <Row task={TASKS.market} theirs className={roomy} />
          {!isPrivate && <Row task={TASKS.gift} theirs />}
          <Row task={TASKS.exam} theirs />
        </ul>
      </Device>
    </div>
  );
}

// Linh in a session ------------------------------------------------------------

export const SESSION = { left: "17:04", part: 0.68 };

/** What An sees of it. */
export function PartnerNow() {
  return (
    <>
      <SamplePill me="An" partner="Linh" theirs />
      <div className="flex items-center gap-3.5 rounded-[10px] border border-hairline bg-paper p-3.5">
        <SmallRing part={SESSION.part}>{SESSION.left}</SmallRing>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-[12px] text-ink-muted">
            <span className="size-2 flex-none rounded-full bg-accent" />
            Đang tập trung đến 10:44
          </span>
          <b className="leading-[1.3] font-semibold">Gửi báo cáo tuần</b>
          <span className="text-[12px] text-ink-muted">Đã xong 1 phiên · 25 phút</span>
        </span>
      </div>
    </>
  );
}

// A habit, and the week of both ------------------------------------------------

const card = "rounded-[10px] border border-hairline bg-surface";

const STREAK = 12;
const READING: HabitDto = {
  id: "reading",
  name: "Đọc sách",
  icon: "book",
  color: "accent",
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  dailyTarget: 20,
  unit: "trang",
  reminderTime: null,
  startDate: "2026-11-01",
  isArchived: false,
  todayCount: 20,
  isDoneToday: true,
  currentStreak: STREAK,
  longestStreak: 21,
  recentDays: Array.from({ length: STREAK }, (_, i) => addDays(TODAY, i + 1 - STREAK)),
};

/** Its parts are drawn once it can be seen. */
export function SampleHabit() {
  const [ref, turn] = useTurnsOnceSeen();
  return (
    <Turn value={turn(0)}>
      <div ref={ref} className={`${card} flex flex-col gap-2 px-3 py-2.5`}>
        <div className="flex items-center gap-3">
          <HabitRing habit={READING} today={TODAY} className="size-[46px] min-[880px]:size-12" />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <b className="font-semibold">{READING.name}</b>
            <span className="text-[12px] text-ink-muted">
              <b className="font-semibold text-ink">Đã xong</b> · {READING.todayCount}/{READING.dailyTarget} {READING.unit}
            </span>
          </span>
          <span className="grid size-11 flex-none place-items-center rounded-xl bg-ink text-paper">
            <Icon name="check" strokeWidth={2.2} />
          </span>
        </div>
        <div className="grid grid-cols-[minmax(134px,auto)_minmax(0,1fr)] items-center gap-2.5">
          <span className="flex items-center gap-2">
            <Flame streak={STREAK} done className="h-9" />
            <span className="flex flex-col gap-px whitespace-nowrap">
              <span className="flex items-baseline gap-[5px]">
                <b className="text-[28px] leading-none tracking-[-0.02em]">{STREAK}</b>
                <span className="text-[13px] font-semibold">ngày</span>
              </span>
              <span className="text-[12px] text-ink-muted">Dài nhất {READING.longestStreak} ngày</span>
            </span>
          </span>
          <span className="flex min-w-0 flex-col gap-1">
            <ChainDates today={TODAY} most={7} className="leading-[14px]" />
            <DayChain habit={READING} today={TODAY} most={7} className="[--band:24px]" />
          </span>
        </div>
      </div>
    </Turn>
  );
}

const PEOPLE = ["Tôi", "Linh"];
/** Tasks that each of them has done, from Sunday on. */
const WEEK = [[3, 4], [5, 3], [2, 5], [6, 2], [4, 6], [7, 5], [5, 3]];
const DAYS = weekdayHeaders(0);
const MOST = Math.max(...WEEK.flat());
/** The line around the lighter colour keeps it apart from the card. */
const DOT = ["bg-ink", "bg-accent-2 shadow-[inset_0_0_0_1px_var(--ink)]"];
const BAR = ["bg-ink", "border border-b-0 border-ink bg-accent-2"];

function Fact({ title, values }: { title: string; values: (number | string)[] }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[12px] font-semibold text-ink-muted">{title}</span>
      <span className="flex gap-3.5">
        {values.map((value, i) => (
          <span key={PEOPLE[i]}>
            <span className="flex items-center gap-[5px] text-[12px] text-ink-muted">
              <span className={`size-[9px] rounded-full ${DOT[i]}`} />
              {PEOPLE[i]}
            </span>
            <b className="text-[19px] leading-[1.2] tracking-[-0.02em]">{value}</b>
          </span>
        ))}
      </span>
    </div>
  );
}

export function SampleWeek() {
  const total = (person: number) => WEEK.reduce((sum, counts) => sum + counts[person], 0);
  return (
    <div className={`${card} flex flex-col gap-3 p-3`}>
      <div className="grid grid-cols-2 gap-4">
        <Fact title="Việc hoàn thành" values={[total(0), total(1)]} />
        <Fact title="Đúng hạn" values={["88%", "89%"]} />
      </div>
      <div aria-hidden="true">
        <div className="flex h-[120px] border-b border-outline min-[880px]:h-32">
          {WEEK.map((counts, day) => (
            <span key={day} className="flex h-full min-w-0 flex-1 items-end justify-center gap-1">
              {counts.map((count, i) => (
                <span key={i} style={{ height: `${(100 * count) / MOST}%` }} className={`w-[13px] rounded-t-[3px] min-[880px]:w-3.5 ${BAR[i]}`} />
              ))}
            </span>
          ))}
        </div>
        <div className="flex pt-[5px] text-[11px] leading-[14px] text-ink-muted">
          {DAYS.map((day) => (
            <span key={day} className="flex-1 text-center">
              {day}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
