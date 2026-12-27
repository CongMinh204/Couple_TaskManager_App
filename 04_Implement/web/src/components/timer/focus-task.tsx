"use client";

import { useRef, useState } from "react";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { PriorityChip } from "@/components/tasks/task-bits";
import { clock } from "@/components/tasks/task-format";
import { TaskLink } from "@/components/tasks/task-link";
import { Icon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/menu";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { ShownHistory } from "@/hooks/use-shown-history";
import { useTexts } from "@/i18n/use-texts";
import { byDay, minutesOf, type FocusShare } from "@/lib/focus-history";
import type { HistorySessionDto } from "@/server/dtos/timer";
import { minutesText, periodTitle, repeatText } from "./history-format";

/** A month with more sessions than this opens with its latest day only. */
const FOLD_FROM = 8;

const item = "flex h-11 w-full items-center gap-3 rounded-lg px-3 text-[14px] font-medium hover:bg-track";

function SessionLine({
  session,
  timeZone,
  onMove,
}: {
  session: HistorySessionDto;
  timeZone: string;
  /** Left out when the session can only be viewed. */
  onMove?: () => void;
}) {
  const t = useTexts();
  const dots = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const { removeSession } = usePendingDeletes();
  const isComputer = useMediaQuery("(min-width: 880px)");
  const time = `${clock(session.startedAt, timeZone)} – ${clock(session.endsAt, timeZone)}`;
  return (
    <li className="flex items-center gap-3 border-t border-hairline px-1 py-[9px]">
      <span className="grid size-9 flex-none place-items-center rounded-[10px] bg-highlight">
        <Icon name="timer" size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{time}</span>
        <span className="text-[12px] text-ink-muted">{t.timer.types[session.type]}</span>
      </span>
      <b className="text-[14px] whitespace-nowrap">{t.time.minutes(session.minutes)}</b>
      {onMove && (
        <button
          ref={dots}
          type="button"
          aria-label={t.history.editSession(time)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className="-my-0.5 -mr-2 -ml-1 grid size-10 flex-none place-items-center rounded-lg hover:bg-track aria-expanded:bg-track"
        >
          <Icon name="more" />
        </button>
      )}
      {menuOpen && onMove && (
        <Menu field={dots} label={t.history.editSession(time)} move={isComputer ? [-1, -4] : [-4, -15]} onClose={() => setMenuOpen(false)}>
          <button type="button" role="menuitem" onClick={onMove} data-changes="" className={item}>
            <Icon name="swap" size={18} />
            {session.task ? t.history.changeTask : t.history.addTask}
          </button>
          <hr className="mx-3 my-1.5 border-hairline" />
          <button type="button" role="menuitem" onClick={() => removeSession(session.id)} data-changes="" className={`${item} text-danger`}>
            <Icon name="trash" size={18} />
            {t.history.deleteSession}
          </button>
        </Menu>
      )}
    </li>
  );
}

/** SC-08, a row that is open: the sessions of one task in the day, week or month. */
export function FocusTask({
  share,
  history,
  onMove,
}: {
  share: FocusShare;
  history: ShownHistory;
  onMove: (session: HistorySessionDto) => void;
}) {
  const t = useTexts();
  const { place, range, readOnly, timeZone } = history;
  const { task, minutes, percent, sessions } = share;
  const days = byDay(sessions, timeZone);
  const folds = place.period === "month" && sessions.length > FOLD_FROM;
  const [opened, setOpened] = useState<Record<string, boolean>>({});

  const list = (of: HistorySessionDto[]) => (
    <ul className="border-b border-hairline">
      {of.map((s) => (
        <SessionLine key={s.id} session={s} timeZone={timeZone} onMove={readOnly ? undefined : () => onMove(s)} />
      ))}
    </ul>
  );
  const sum = (of: HistorySessionDto[]) => `${minutesText(t, minutesOf(of))} · ${t.timer.sessions(of.length)}`;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[13px] text-ink-muted">
        {task && <PriorityChip priority={task.priority} />}
        <span>{[repeatText(t, share), range && periodTitle(t, place.period, range)].filter(Boolean).join(" · ")}</span>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2.5">
        <b className="text-[26px] tracking-[-0.02em]">{minutesText(t, minutes)}</b>
        <span className="text-[13px] text-ink-muted">
          {t.history.share(percent, place.period)} · {t.timer.sessions(sessions.length)}
        </span>
      </div>
      {place.period === "day" ? (
        list(sessions)
      ) : folds ? (
        <div>
          {days.map((day, i) => {
            const open = opened[day.date] ?? i === 0;
            return (
              <section key={day.date}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpened({ ...opened, [day.date]: !open })}
                  className={`flex h-[46px] w-full items-center gap-2 px-1 text-[13px] font-semibold ${open ? "" : "border-b border-hairline text-ink-muted"}`}
                >
                  <Icon name={open ? "down" : "chevron"} size={14} />
                  <span className="flex-1 text-left">{t.dates.long(day.date)}</span>
                  <span>{sum(day.sessions)}</span>
                </button>
                {open && list(day.sessions)}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {days.map((day) => (
            <section key={day.date}>
              <h3 className="flex gap-2 px-1 pb-1.5 text-[13px] font-semibold text-ink-muted">
                <span className="flex-1">{t.dates.long(day.date)}</span>
                <span>{sum(day.sessions)}</span>
              </h3>
              {list(day.sessions)}
            </section>
          ))}
        </div>
      )}
      {task && (
        <TaskLink
          id={task.id}
          className="flex items-center gap-3 rounded-[10px] border border-hairline bg-surface p-3 min-[880px]:bg-paper"
        >
          <Icon name="today" className="flex-none text-ink-muted" />
          <span className="flex-1">{t.history.openTask}</span>
          <Icon name="chevron" size={16} />
        </TaskLink>
      )}
    </>
  );
}
