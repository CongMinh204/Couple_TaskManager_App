"use client";

import { useId } from "react";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { PriorityChip } from "@/components/tasks/task-bits";
import { clock, longDate } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { Floating, POPUP_PLACE } from "@/components/ui/popup";
import { useCalendar, useTaskGroups } from "@/hooks/use-tasks";
import { bucketByDay } from "@/lib/calendar";
import { localDate } from "@/lib/task-groups";
import type { HistorySessionDto, HistoryTaskDto } from "@/server/dtos/timer";
import type { TaskDto } from "@/server/dtos/task";
import { TYPE_LABELS } from "./timer-format";

const toChoice = (t: TaskDto): HistoryTaskDto => ({
  id: t.id,
  title: t.title,
  priority: t.priority,
  seriesId: t.seriesId,
  repeat: t.recurrence?.type ?? null,
});

/** UC-25, board "Đổi việc của phiên": the tasks of the day of the session first, then the others still to do. */
export function MoveSession({
  session,
  known,
  timeZone,
  onPick,
  onClose,
}: {
  session: HistorySessionDto;
  /** The sessions on the screen: what was worked on that day may be a task that is done since. */
  known: HistorySessionDto[];
  timeZone: string;
  onPick: (task: HistoryTaskDto | null) => void;
  onClose: () => void;
}) {
  const title = useId();
  const { isHidden } = usePendingDeletes();
  const day = localDate(new Date(session.startedAt), timeZone);
  const groups = useTaskGroups({});
  const calendar = useCalendar({ from: day, to: day });
  const loading = groups.isLoading || calendar.isLoading;

  const listed = new Set<string>();
  const once = (tasks: (HistoryTaskDto | null)[]) =>
    tasks.filter((t): t is HistoryTaskDto => !!t && !listed.has(t.id) && !!listed.add(t.id));
  const shown = (tasks: TaskDto[] = []) => tasks.filter((t) => !isHidden(t)).map(toChoice);
  const ofDay = once([
    session.task,
    ...known.filter((s) => localDate(new Date(s.startedAt), timeZone) === day).map((s) => s.task),
    ...shown(bucketByDay(calendar.data?.tasks ?? [], timeZone, day, day)[day]),
  ]);
  const todo = groups.data && [...groups.data.overdue, ...groups.data.today.filter((t) => t.status === "todo"), ...groups.data.upcoming];
  const others = once(shown(todo));

  const option = (task: HistoryTaskDto | null) => {
    const picked = task?.id === session.task?.id;
    return (
      <button
        key={task?.id ?? ""}
        type="button"
        role="option"
        aria-selected={picked}
        onClick={() => {
          if (!picked) onPick(task);
          onClose();
        }}
        className="flex min-h-[46px] w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left hover:bg-track aria-selected:bg-highlight aria-selected:font-semibold"
      >
        <span className="min-w-0 flex-1 wrap-break-word">{task?.title ?? "Không gắn việc"}</span>
        {task && <PriorityChip priority={task.priority} />}
        {picked && <Icon name="check" size={18} strokeWidth={2.2} />}
      </button>
    );
  };
  const group = (name: string, tasks: HistoryTaskDto[]) =>
    tasks.length > 0 && (
      <div role="group" aria-label={name}>
        <div className="px-3 pt-2 pb-0.5 text-[12px] font-semibold text-ink-muted">{name}</div>
        {tasks.map(option)}
      </div>
    );

  return (
    <Floating labelledBy={title} onClose={onClose} className={`${POPUP_PLACE} overflow-y-auto`}>
      <div className="px-2.5 pt-5 pb-[max(26px,env(safe-area-inset-bottom))] min-[880px]:pb-5">
        <div className="px-3 pb-2">
          <h3 id={title} className="text-[17px] font-bold">
            {session.task ? "Đổi việc của phiên này" : "Gắn việc cho phiên này"}
          </h3>
          <p className="text-[13px] text-ink-muted">
            {TYPE_LABELS[session.type]} · {clock(session.startedAt, timeZone)} – {clock(session.endsAt, timeZone)} · {session.minutes} phút
          </p>
        </div>
        {loading ? (
          <p className="px-3 py-2 text-[14px] text-ink-muted">Đang tải…</p>
        ) : (
          <div role="listbox" aria-labelledby={title}>
            {option(null)}
            {group(`Việc của ${longDate(day)}`, ofDay)}
            {group("Việc khác", others)}
          </div>
        )}
      </div>
    </Floating>
  );
}
