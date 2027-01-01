"use client";

import { useState } from "react";
import { PriorityChip } from "@/components/tasks/task-bits";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icons";
import { PillSwitch } from "@/components/ui/pill-switch";
import { historyAddress, type HistoryPlace, type ShownHistory } from "@/hooks/use-shown-history";
import { named } from "@/i18n/named";
import { useTexts } from "@/i18n/use-texts";
import { changeTo } from "@/lib/address";
import { byDay, minutesOf, type FocusShare } from "@/lib/focus-history";
import { localDate } from "@/lib/task-groups";
import type { HistoryPeriod, HistorySessionDto, TimerSessionDto } from "@/server/dtos/timer";
import type { Priority } from "@/server/dtos/task";
import { periodTitle, shareTitle } from "./history-format";

const PERIODS: HistoryPeriod[] = ["day", "week", "month"];
/** Tasks that show at once; the others are behind "Xem thêm". */
const FIRST = 8;

const go = (place: HistoryPlace) => changeTo(historyAddress(place));

/** SC-08 field 1. The day that shows stays in the picture when the period changes. */
export function PeriodPills({ history: { place, sessions, isCurrent, today, timeZone } }: { history: ShownHistory }) {
  const t = useTexts();
  const change = (period: HistoryPeriod) => {
    const last = sessions[0] && localDate(new Date(sessions[0].startedAt), timeZone);
    // Without a date the latest day is meant, whatever the period.
    go({ ...place, period, date: place.date && (last ?? (isCurrent ? today : place.date)) });
  };
  return (
    <div className="self-start">
      <PillSwitch label={t.history.by} value={place.period} options={named(PERIODS, t.history.periods)} onChange={change} />
    </div>
  );
}

const arrow = "grid size-10 flex-none place-items-center rounded-lg hover:bg-track disabled:hover:bg-transparent";

/** SC-08 field 2: which day, week or month it is, and the way to the others. */
export function PeriodStepper({ history }: { history: ShownHistory }) {
  const t = useTexts();
  const { place, range, isCurrent, isPrevious, earlier, later, isPending } = history;
  const recent = isCurrent ? t.history.current[place.period] : isPrevious ? t.history.last[place.period] : null;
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
      {step(t.history.earlier, "back", earlier)}
      <div aria-live="polite" className="flex-1 text-center font-medium">
        {range && periodTitle(t, place.period, range)}
        {recent && <span className="block text-xs font-normal text-ink-muted">{recent}</span>}
      </div>
      {step(t.history.later, "chevron", later)}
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
  const t = useTexts();
  const { task, minutes, percent, sessions } = share;
  const row = "flex flex-col gap-2 py-3";
  const content = (
    <>
      <span className="flex w-full items-baseline gap-3">
        <span className={`min-w-0 flex-1 font-medium wrap-break-word ${task ? "" : "text-ink-muted"}`}>{shareTitle(t, share)}</span>
        <b className="text-base whitespace-nowrap">{t.time.short(minutes)}</b>
      </span>
      <span className="flex w-full items-center gap-3">
        <span className="h-3 flex-1 rounded-sm bg-sidebar">
          <span
            className={`block h-full rounded-sm border ${PRIORITY_FILL[task?.priority ?? "none"]}`}
            style={{ width: `${(100 * minutes) / longest}%` }}
          />
        </span>
        <b className="w-9 text-right text-sm">{percent}%</b>
      </span>
      <span className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
        {task && <PriorityChip priority={task.priority} />}
        <span>{t.timer.sessions(sessions.length)}</span>
        {task?.seriesId && days > 1 && <span>{t.history.together(days)}</span>}
        {onOpen && <Icon name="chevron" size={16} className="ml-auto" />}
      </span>
    </>
  );
  if (!onOpen) return <li className={`border-t border-hairline ${row}`}>{content}</li>;
  return (
    // The line has the width of the words, and what lights up under the pointer goes past them.
    <li className="border-t border-hairline">
      <button
        type="button"
        onClick={onOpen}
        aria-current={picked || undefined}
        className={`${row} -mx-2 w-[calc(100%+16px)] rounded-lg px-2 text-left hover:bg-track/50 aria-[current=true]:bg-highlight`}
      >
        {content}
      </button>
    </li>
  );
}

/** SC-08 field 3. `ofToday` says that it is of today where the screen does not. */
export function TotalTime({ minutes, count, ofToday = false }: { minutes: number; count: number; ofToday?: boolean }) {
  const t = useTexts();
  const words = [ofToday ? t.timer.focusTimeToday : t.timer.focusTime, t.timer.sessions(count), count > 0 && t.timer.average(Math.round(minutes / count))];
  return (
    <div className="flex flex-wrap items-baseline gap-3">
      <b className="text-2xl">{t.time.short(minutes)}</b>
      <span className="text-sm text-ink-muted">{words.filter(Boolean).join(" · ")}</span>
    </div>
  );
}

/** SC-08 fields 3 and 4: how much time there was, and where it went. A row opens its sessions. */
export function FocusBars({ history, onOpen }: { history: ShownHistory; onOpen: (row: string) => void }) {
  const t = useTexts();
  const { place, sessions, shares, timeZone, isCurrent, hasAny, isPending, isError } = history;
  const shown = historyAddress({ ...place, row: undefined });
  const [all, setAll] = useState<string>();

  if (isPending) return <p className="late py-6 text-center text-base text-ink-muted">{t.common.loading}</p>;
  if (isError) {
    return (
      <p role="alert" className="text-base text-danger">
        {t.history.failed}
      </p>
    );
  }
  if (!sessions.length) {
    return (
      <EmptyState icon="timer" className="py-20">
        {isCurrent ? t.history.noneYet(place.period) : t.history.none}
        {hasAny && (
          <button
            type="button"
            onClick={() => go({ period: place.period })}
            className="inline-flex h-9 items-center rounded-lg bg-track px-4 text-sm font-medium whitespace-nowrap text-ink"
          >
            {t.history.toLatest(place.period)}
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
      <ul className="border-b border-hairline">
        {(rest.length ? tasks.slice(0, FIRST) : tasks).map(bar)}
        {rest.length > 0 && (
          <li className="border-t border-hairline">
            <button
              type="button"
              onClick={() => setAll(shown)}
              className="-mx-2 flex h-11 w-[calc(100%+16px)] items-center gap-2 rounded-lg px-2 text-left text-sm font-medium text-ink-muted hover:bg-track/50"
            >
              <Icon name="down" size={16} />
              <span className="flex-1">{t.history.moreTasks(rest.length)}</span>
              {t.time.short(minutesOf(rest))}
            </button>
          </li>
        )}
        {others.map(bar)}
      </ul>
    </>
  );
}
