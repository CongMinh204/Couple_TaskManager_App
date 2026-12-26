"use client";

import { useId } from "react";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { LabelTag, PriorityChip } from "@/components/tasks/task-bits";
import { clock } from "@/components/tasks/task-format";
import { TaskLink } from "@/components/tasks/task-link";
import { PRIORITY_FILL } from "@/components/timer/focus-bars";
import { minutesText } from "@/components/timer/history-format";
import { Icon } from "@/components/ui/icons";
import { CloseButton, Floating, LIST_PLACE } from "@/components/ui/popup";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useLabelFocus, useLabelTasks } from "@/hooks/use-statistics";
import { useTexts } from "@/i18n/use-texts";
import { labelShares, NO_LABEL, OTHERS, percentsOf, type LabelShare, type Measure } from "@/lib/statistics";
import { localDate } from "@/lib/task-groups";
import type { BarDto, LabelFocusDto, LabelTaskDto, StatSpan } from "@/server/dtos/statistics";
import type { Counted } from "./bar-chart";
import { Swatch } from "./label-look";
import { barName, measureTexts, shareName, spanText } from "./stats-format";

/** Of a long list only the rows that show are drawn. */
const item = "border-t border-hairline [content-visibility:auto] first:border-t-0";
const link = "-mx-2 rounded-lg px-2 hover:bg-surface";
const more = "flex flex-wrap items-center gap-y-1 text-[12px] text-ink-muted";

/** A completed task. The clock is that of the owner. `labelled`: the tasks of several labels are together. */
function DoneRow({ task, timeZone, labelled }: { task: LabelTaskDto; timeZone: string; labelled: boolean }) {
  const t = useTexts();
  return (
    <li className={`${item} [contain-intrinsic-size:auto_68px]`}>
      <TaskLink id={task.id} popup className={`flex items-center gap-3 py-[11px] ${link}`}>
        <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <span className="leading-[1.35] font-medium wrap-break-word">{task.title}</span>
          <span className={`${more} gap-x-3`}>
            <PriorityChip priority={task.priority} />
            {task.daysLate ? <b className="font-semibold text-danger">{t.stats.late(task.daysLate)}</b> : t.stats.onTime}
            {task.focusMinutes > 0 && (
              <span className="inline-flex items-center gap-1">
                <Icon name="timer" size={13} />
                <span className="sr-only">{t.tasks.focused}</span>
                {measureTexts(t, "focusMinutes").say(task.focusMinutes)}
              </span>
            )}
            {labelled && task.label && <LabelTag label={task.label} />}
          </span>
        </span>
        <span className="text-[13px] whitespace-nowrap text-ink-muted">
          {t.stats.doneAt(<b className="font-semibold text-ink">{clock(task.completedAt, timeZone)}</b>)}
        </span>
        <Icon name="chevron" size={14} strokeWidth={2} className="flex-none text-ink-muted" />
      </TaskLink>
    </li>
  );
}

/** By the day they were done on, the last one first. */
function DoneDays({ tasks, today, ...row }: { tasks: LabelTaskDto[]; today: string; timeZone: string; labelled: boolean }) {
  const t = useTexts();
  const days: { day: string; tasks: LabelTaskDto[] }[] = [];
  for (const task of tasks) {
    const day = localDate(new Date(task.completedAt), row.timeZone);
    if (days[days.length - 1]?.day !== day) days.push({ day, tasks: [] });
    days[days.length - 1].tasks.push(task);
  }
  return (
    <div className="flex flex-col gap-3.5">
      {days.map(({ day, tasks }) => (
        <section key={day}>
          <h4 className="sticky top-0 z-[1] flex justify-between border-b border-hairline bg-paper pb-1.5 text-[13px] font-semibold text-ink-muted">
            <span>{barName(t, { from: day, to: day }, "day", today, true)}</span>
            <span>{t.tasks.count(tasks.length)}</span>
          </h4>
          <ul>
            {tasks.map((task) => (
              <DoneRow key={task.id} task={task} {...row} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** As in the focus history: the time of a task in the colour of its priority. */
function FocusRow({ share, percent, longest, labelled }: { share: LabelFocusDto; percent: number; longest: number; labelled: boolean }) {
  const t = useTexts();
  const { task, minutes, sessions, days } = share;
  const content = (
    <>
      <span className="flex items-baseline gap-2.5">
        <span className={`min-w-0 flex-1 leading-[1.35] font-medium wrap-break-word ${task ? "" : "text-ink-muted"}`}>{task?.title ?? t.timer.noTask}</span>
        <b className="text-[14px] whitespace-nowrap">{minutesText(t, minutes)}</b>
      </span>
      <span className="flex items-center gap-2.5">
        <span aria-hidden="true" className="h-3.5 flex-1 rounded-[4px] bg-sidebar">
          <span
            className={`block h-full min-w-1 rounded-[4px] border ${PRIORITY_FILL[task?.priority ?? "none"]}`}
            style={{ width: `${(100 * minutes) / longest}%` }}
          />
        </span>
        <b className="w-[34px] text-right text-[13px]">{percent}%</b>
      </span>
      <span className={`${more} gap-x-2.5`}>
        {task && <PriorityChip priority={task.priority} />}
        <span>{t.timer.sessions(sessions)}</span>
        {task && <span>{task.seriesId && days > 1 ? t.history.together(days) : task.isDone ? t.tasks.done : t.stats.inProgress}</span>}
        {labelled && task?.label && <LabelTag label={task.label} />}
        {task && <Icon name="chevron" size={14} strokeWidth={2} className="ml-auto" />}
      </span>
    </>
  );
  const row = "flex flex-col gap-[7px] py-3";
  return (
    <li className={`${item} [contain-intrinsic-size:auto_98px]`}>
      {task ? (
        <TaskLink id={task.id} popup className={`${row} ${link}`}>
          {content}
        </TaskLink>
      ) : (
        <div className={row}>{content}</div>
      )}
    </li>
  );
}

/** The tasks behind a label, in the whole span or in one column. A task opens its details over this window. */
export function LabelPopup({
  person,
  named,
  share: opened,
  measure,
  span,
  bar,
  onClose,
}: {
  person: Counted;
  /** Two people are on the screen, so it says whose tasks these are. */
  named: boolean;
  /** The label as it was when it was pressed. */
  share: LabelShare;
  measure: Measure;
  span: StatSpan;
  bar?: BarDto;
  onClose: () => void;
}) {
  const t = useTexts();
  const id = useId();
  const computer = useMediaQuery("(min-width: 880px)");
  const { isHidden } = usePendingDeletes();
  const { stats, parts, ownerId, timeZone } = person;
  // The numbers follow what happens to a task over this window.
  const now = labelShares(parts, bar?.labels ?? stats.byLabel, measure).find(({ part }) => part.key === opened.part.key);
  const { part, labels, amount, percent } = now ?? { ...opened, amount: 0, percent: 0 };

  const { from, to } = bar ?? stats;
  const byDay = measure === "completed" && from !== to;
  const asked = { ownerId, from, to, labels: labels.map((label) => label.id).join() || NO_LABEL };
  const isTasks = measure === "completed";
  const completed = useLabelTasks(asked, isTasks);
  const focus = useLabelFocus(asked, !isTasks);
  const { isPending, isError } = isTasks ? completed : focus;
  const tasks = (completed.data ?? []).filter((task) => !isHidden(task));
  const shares = focus.data ?? [];

  const sum = measureTexts(t, measure).say(amount);
  const words = [
    named && person.name,
    bar ? barName(t, bar, stats.unit, stats.today, computer) : spanText(t, span, stats.today),
    ...(amount
      ? [
          isTasks ? sum : `${sum} ${t.stats.focusTime}`,
          bar ? t.stats.shareOf(percent, stats.unit) : `${percent}%`,
          tasks.length > 0 && t.stats.onTimeCount(tasks.filter((task) => !task.daysLate).length),
          shares.length > 0 && t.timer.sessions(shares.reduce((all, share) => all + share.sessions, 0)),
        ]
      : []),
  ].filter(Boolean);
  const labelled = part.key === OTHERS && labels.length > 1;
  const percents = percentsOf(shares.map((share) => share.minutes));
  const longest = Math.max(...shares.map((share) => share.minutes));

  return (
    <Floating labelledBy={id} className={`${LIST_PLACE} overflow-hidden`} onClose={onClose}>
      <div className="flex flex-col gap-3.5 px-5 pt-5 pb-[max(28px,env(safe-area-inset-bottom))] min-[880px]:pb-5">
        <div className="flex items-start gap-2.5">
          <div className="min-w-0 flex-1">
            <h3 id={id} className="flex items-center gap-[9px] text-[22px] leading-[1.3] font-bold tracking-[-0.02em]">
              <Swatch part={part} className="size-4 rounded-[5px]" />
              <span className="min-w-0 wrap-break-word">{shareName(t, { part, labels, amount, percent })}</span>
            </h3>
            <p className="mt-[3px] text-[13px] text-ink-muted">{words.join(" · ")}</p>
          </div>
          <CloseButton className="-mt-2 -mr-3 size-11" />
        </div>
        {/* The scrollbar goes into the space at the right, not into the list. */}
        <div
          className={`-mx-5 -mb-2 max-h-[min(500px,calc(100dvh-170px))] overflow-y-auto overscroll-contain px-5 min-[880px]:max-h-[min(476px,calc(100dvh-190px))] ${
            byDay ? "" : "-mt-1"
          }`}
        >
          {isPending || isError ? (
            <p role={isError ? "alert" : undefined} className={`py-3 text-[14px] ${isError ? "text-danger" : "text-ink-muted"}`}>
              {isError ? t.stats.listFailed : t.common.loading}
            </p>
          ) : !tasks.length && !shares.length ? (
            <p className="py-3 text-[14px] text-ink-muted">{isTasks ? t.stats.noTasksLeft : t.stats.noSessionsLeft}</p>
          ) : byDay ? (
            <DoneDays tasks={tasks} today={stats.today} timeZone={timeZone} labelled={labelled} />
          ) : (
            <ul>
              {tasks.map((task) => (
                <DoneRow key={task.id} task={task} timeZone={timeZone} labelled={labelled} />
              ))}
              {shares.map((share, i) => (
                <FocusRow key={share.task?.id ?? "none"} share={share} percent={percents[i]} longest={longest} labelled={labelled} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </Floating>
  );
}
