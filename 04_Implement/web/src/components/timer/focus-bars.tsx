"use client";

import { useState } from "react";
import { PriorityChip } from "@/components/tasks/task-bits";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icons";
import { PillSwitch } from "@/components/ui/pill-switch";
import { historyAddress, type HistoryPlace, type ShownHistory } from "@/hooks/use-shown-history";
import { changeTo } from "@/lib/address";
import { byDay, minutesOf, type FocusShare } from "@/lib/focus-history";
import { localDate } from "@/lib/task-groups";
import { hoursMinutes } from "@/lib/timer";
import type { HistoryPeriod, HistorySessionDto, TimerSessionDto } from "@/server/dtos/timer";
import type { Priority } from "@/server/dtos/task";
import { minutesText, PERIOD_WORD, periodTitle, shareTitle } from "./history-format";

const PERIODS: { value: HistoryPeriod; label: string }[] = [
  { value: "day", label: "Ngày" },
  { value: "week", label: "Tuần" },
  { value: "month", label: "Tháng" },
];
/** Under the title of the current period and of the one before it. */
const RECENT: Record<HistoryPeriod, [string, string]> = {
  day: ["Hôm nay", "Hôm qua"],
  week: ["Tuần này", "Tuần trước"],
  month: ["Tháng này", "Tháng trước"],
};
/** Tasks that show at once; the others are behind "Xem thêm". */
const FIRST = 8;

const go = (place: HistoryPlace) => changeTo(historyAddress(place));

/** SC-08 field 1. The day that shows stays in the picture when the period changes. */
export function PeriodPills({ history: { place, sessions, isCurrent, today, timeZone } }: { history: ShownHistory }) {
  const change = (period: HistoryPeriod) => {
    const last = sessions[0] && localDate(new Date(sessions[0].startedAt), timeZone);
    // Without a date the latest day is meant, whatever the period.
    go({ ...place, period, date: place.date && (last ?? (isCurrent ? today : place.date)) });
  };
  return (
    <div className="self-start">
      <PillSwitch label="Xem theo" value={place.period} options={PERIODS} onChange={change} />
    </div>
  );
}

const arrow = "grid size-10 flex-none place-items-center rounded-lg hover:bg-track disabled:hover:bg-transparent";

/** SC-08 field 2: which day, week or month it is, and the way to the others. */
export function PeriodStepper({ history }: { history: ShownHistory }) {
  const { place, range, isCurrent, isPrevious, earlier, later, isPending } = history;
  const recent = isCurrent ? RECENT[place.period][0] : isPrevious ? RECENT[place.period][1] : null;
  const step = (label: string, icon: "back" | "chevron", date?: string) => (
    <button
      type="button"
      aria-label={label}
      disabled={!date}
      onClick={() => go({ ...place, date })}
      className={`${arrow} ${isPending ? "" : "disabled:opacity-30"}`}
    >
      <Icon name={icon} />
    </button>
  );
  return (
    <div className="-mx-2 flex min-h-10 items-center">
      {step("Lùi lại", "back", earlier)}
      <div aria-live="polite" className="flex-1 text-center leading-[1.3] font-bold">
        {range && periodTitle(place.period, range)}
        {recent && <span className="block text-[12px] font-medium text-ink-muted">{recent}</span>}
      </div>
      {step("Tới", "chevron", later)}
    </div>
  );
}

/** As the priority chips of the tasks (BR-10), and what is not a task. */
export const PRIORITY_FILL: Record<Priority | "none", string> = {
  high: "border-ink bg-ink",
  medium: "border-ink bg-accent-soft",
  low: "border-ink bg-paper",
  none: "border-ink-muted bg-[repeating-linear-gradient(135deg,var(--track)_0_4px,var(--paper)_4px_8px)]",
};

/** A row of its time beside the row with the most. With `onOpen` it is a button. */
export function Bar({
  share,
  longest,
  days = 1,
  picked,
  onOpen,
}: {
  share: FocusShare<HistorySessionDto | TimerSessionDto>;
  longest: number;
  days?: number;
  picked?: boolean;
  onOpen?: () => void;
}) {
  const { task, minutes, percent, sessions } = share;
  const row = "flex w-full flex-col gap-[7px] border-t border-hairline py-3";
  const content = (
    <>
      <span className="flex w-full items-baseline gap-2.5">
        <span className={`min-w-0 flex-1 leading-[1.35] font-medium wrap-break-word ${task ? "" : "text-ink-muted"}`}>{shareTitle(share)}</span>
        <b className="text-[14px] whitespace-nowrap">{minutesText(minutes)}</b>
      </span>
      <span className="flex w-full items-center gap-2.5">
        <span className="h-3.5 flex-1 rounded-[4px] bg-sidebar">
          <span
            className={`block h-full rounded-[4px] border ${PRIORITY_FILL[task?.priority ?? "none"]}`}
            style={{ width: `${(100 * minutes) / longest}%` }}
          />
        </span>
        <b className="w-[34px] text-right text-[13px]">{percent}%</b>
      </span>
      <span className="flex w-full flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-ink-muted">
        {task && <PriorityChip priority={task.priority} />}
        <span>{sessions.length} phiên</span>
        {task?.seriesId && days > 1 && <span>Lặp lại · gộp {days} ngày</span>}
        {onOpen && <Icon name="chevron" size={14} className="ml-auto" />}
      </span>
    </>
  );
  if (!onOpen) return <li className={row}>{content}</li>;
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        aria-current={picked || undefined}
        className={`${row} px-2 text-left hover:bg-surface aria-[current=true]:rounded-lg aria-[current=true]:bg-highlight`}
      >
        {content}
      </button>
    </li>
  );
}

/** SC-08 field 3. `period` names it where the screen does not. */
export function TotalTime({ minutes, count, period }: { minutes: number; count: number; period?: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-2.5">
      <b className="text-[26px] leading-[1.1] tracking-[-0.02em]">{hoursMinutes(minutes)}</b>
      <span className="text-[13px] text-ink-muted">
        tập trung{period && ` ${period}`} · {count} phiên{count > 0 && ` · TB ${Math.round(minutes / count)}p mỗi phiên`}
      </span>
    </div>
  );
}

/** SC-08 fields 3 and 4: how much time there was, and where it went. A row opens its sessions. */
export function FocusBars({ history, onOpen }: { history: ShownHistory; onOpen: (row: string) => void }) {
  const { place, sessions, shares, timeZone, isCurrent, hasAny, isPending, isError } = history;
  const shown = historyAddress({ ...place, row: undefined });
  const [all, setAll] = useState<string>();

  if (isPending) return <p className="late text-[14px] text-ink-muted">Đang tải…</p>;
  if (isError) {
    return (
      <p role="alert" className="text-[14px] text-danger">
        Không tải được lịch sử.
      </p>
    );
  }
  if (!sessions.length) {
    return (
      <EmptyState icon="timer" className="py-[90px]">
        {isCurrent ? `${RECENT[place.period][0]} chưa có phiên tập trung nào` : "Không có phiên tập trung nào"}
        {hasAny && (
          <button
            type="button"
            onClick={() => go({ period: place.period })}
            className="inline-flex h-9 items-center rounded-lg bg-track px-3.5 text-[13px] font-semibold whitespace-nowrap text-ink"
          >
            Xem {PERIOD_WORD[place.period]} gần nhất có phiên
          </button>
        )}
      </EmptyState>
    );
  }

  const longest = Math.max(...shares.map((s) => s.minutes));
  const tasks = shares.filter((s) => s.task);
  const others = shares.filter((s) => !s.task);
  const rest = all === shown ? [] : tasks.slice(FIRST);
  const bar = (share: FocusShare) => (
    <Bar
      key={share.key}
      share={share}
      longest={longest}
      days={byDay(share.sessions, timeZone).length}
      picked={share.key === place.row}
      onOpen={() => onOpen(share.key)}
    />
  );
  return (
    <>
      <TotalTime minutes={minutesOf(sessions)} count={sessions.length} />
      <ul className="-mx-2 border-b border-hairline">
        {(rest.length ? tasks.slice(0, FIRST) : tasks).map(bar)}
        {rest.length > 0 && (
          <li>
            <button
              type="button"
              onClick={() => setAll(shown)}
              className="flex h-12 w-full items-center gap-2 border-t border-hairline px-2 text-left text-[13px] font-semibold text-ink-muted hover:bg-surface"
            >
              <Icon name="down" size={14} />
              <span className="flex-1">Xem thêm {rest.length} việc</span>
              {minutesText(minutesOf(rest))}
            </button>
          </li>
        )}
        {others.map(bar)}
      </ul>
    </>
  );
}
