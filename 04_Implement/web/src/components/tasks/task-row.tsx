"use client";

import Link from "next/link";
import type { KeyboardEvent, MouseEvent } from "react";
import { Icon } from "@/components/ui/icons";
import { SwipeRow } from "@/components/ui/swipe-row";
import { useTaskTimer } from "@/hooks/use-timer";
import { useTexts } from "@/i18n/use-texts";
import { isRefused } from "@/lib/refusal";
import type { TaskDto } from "@/server/dtos/task";
import { CheckBox, LabelTag, PriorityChip } from "./task-bits";
import { timeRange } from "./task-format";
import { TaskLink } from "./task-link";
import { TimeLeftPill } from "./task-timer";
import { highlight } from "@/shared/search";

/**
 * SC-02 field 7. Phones swipe left to show Xóa; computers get a trash button on hover and the
 * Delete key while the row has focus (D6).
 */
export function TaskRow({
  task,
  today,
  viewerTimeZone,
  readOnly,
  onToggle,
  onDelete,
  keyword,
  selected = false,
  column = false,
  onOpen,
}: {
  task: TaskDto;
  today: string;
  viewerTimeZone: string;
  readOnly: boolean;
  onToggle: (done: boolean) => void;
  onDelete: () => void;
  /** Search keyword to highlight in the title (SC-03 field 3). */
  keyword?: string;
  /** Shown in the detail pane next to the list (computers). */
  selected?: boolean;
  /** In one of two columns: the buttons are in the corner, so the line under the title has the whole width. */
  column?: boolean;
  /** Runs before the link opens Task Details; preventDefault keeps the user on this screen. */
  onOpen?: (e: MouseEvent) => void;
}) {
  const t = useTexts();
  const done = task.status === "done";
  const overdue = !done && today !== "" && task.dueDate < today;
  const subDone = task.subtasks.filter((s) => s.isDone).length;
  const timer = useTaskTimer(task.id);
  const corner = column && !readOnly;

  const onKeyDown = (e: KeyboardEvent) => {
    if (!readOnly && (e.key === "Delete" || e.key === "Backspace") && e.target === e.currentTarget.querySelector("a")) {
      e.preventDefault();
      if (!isRefused(e.currentTarget)) onDelete();
    }
  };

  return (
    <SwipeRow
      onDelete={readOnly ? undefined : onDelete}
      onKeyDown={onKeyDown}
      className="first:border-t-0"
      content={`items-start gap-2.5 py-2.5 ${selected ? "rounded-md bg-highlight px-2" : "px-1 data-open:bg-paper"}`}
    >
      {!readOnly && (
        <span className="mt-px">
          <CheckBox
            checked={done}
            label={done ? t.tasks.uncheckOf(task.title) : t.tasks.checkOf(task.title)}
            onChange={onToggle}
          />
        </span>
      )}
      <TaskLink
        id={task.id}
        onClick={onOpen}
        aria-current={selected || undefined}
        className="flex min-w-0 flex-1 gap-2.5 rounded outline-none focus-visible:ring-2 focus-visible:ring-ink"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <span className={`leading-[1.35] font-medium ${done ? "text-ink-muted line-through" : ""} ${corner ? (timer.running ? "pr-30" : "pr-20") : ""}`}>
            {keyword
              ? highlight(task.title, keyword).map((p, i) =>
                  p.match ? (
                    <mark key={i} className="rounded-sm bg-[color-mix(in_srgb,var(--accent-2)_45%,transparent)] text-inherit">
                      {p.text}
                    </mark>
                  ) : (
                    p.text
                  ),
                )
              : task.title}
            {task.isPrivate && (
              <span className="ml-1 inline-flex align-[-2px] text-ink-muted" role="img" aria-label={t.tasks.private}>
                <Icon name="lock" size={14} />
              </span>
            )}
          </span>
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
            <PriorityChip priority={task.priority} />
            {task.dueDate !== today && (
              <span className={overdue ? "font-semibold text-danger" : ""}>{t.tasks.due(t.dates.short(task.dueDate))}</span>
            )}
            <span className="inline-flex items-center gap-[3px]">
              {task.seriesId && (
                <span role="img" aria-label={t.tasks.repeat}>
                  <Icon name="repeat" size={13} />
                </span>
              )}
              {timeRange(t, task, viewerTimeZone)}
            </span>
            {task.label && <LabelTag label={task.label} />}
            {task.subtasks.length > 0 && (
              <span className="inline-flex items-center gap-[3px]">
                <Icon name="checklist" size={13} />
                {subDone}/{task.subtasks.length}
              </span>
            )}
            {readOnly && done && <span>{t.tasks.done}</span>}
          </span>
        </span>
        {timer.running && !corner && <TimeLeftPill running={timer.running} />}
      </TaskLink>
      {/* The one that is always there stays at the edge. A press on the time goes to the link behind it. */}
      <span className={corner ? "pointer-events-none absolute top-2.5 right-1 flex flex-row-reverse *:pointer-events-auto" : "contents"}>
        {corner && timer.running && (
          <span className="pointer-events-none!">
            <TimeLeftPill running={timer.running} />
          </span>
        )}
        {!readOnly && !done && timer.canStart && (
          <Link
            href={`/timer?task=${task.id}`}
            aria-label={t.tasks.timerFor(task.title)}
            className={`-my-1.5 grid size-9 flex-none place-items-center rounded-lg text-ink-muted hover:bg-track ${timer.isPending ? "invisible" : ""}`}
          >
            <Icon name="clock" size={18} />
          </Link>
        )}
        {!readOnly && (
          <button
            type="button"
            onClick={onDelete}
            data-changes=""
            aria-label={t.tasks.deleteOf(task.title)}
            className="-my-1.5 hidden size-9 flex-none place-items-center rounded-lg text-ink-muted hover:bg-track hover:text-danger min-[880px]:group-focus-within:grid min-[880px]:group-hover:grid"
          >
            <Icon name="trash" size={18} />
          </button>
        )}
      </span>
    </SwipeRow>
  );
}
