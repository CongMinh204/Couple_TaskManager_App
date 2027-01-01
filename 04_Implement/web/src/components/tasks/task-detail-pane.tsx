"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { useTexts } from "@/i18n/use-texts";
import type { TaskDto } from "@/server/dtos/task";
import { CheckBox } from "./task-bits";
import { DetailRow, DetailRows, Subtasks, TaskNotes } from "./task-details";
import { focusLabel, timeRange } from "./task-format";
import { StartButton } from "./task-timer";

/** 12px at the sides: with 16 the third button falls on a second line in German once the pane has a scrollbar. */
const action = "inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium";

/**
 * Task Details beside the list on wide screens (mockup "Hôm nay (web)"): the same information and
 * actions as SC-04 for one of the user's own tasks. The task comes from the list, so there is nothing to load.
 */
export function TaskDetailPane({
  task,
  viewerTimeZone,
  onToggle,
  onDelete,
}: {
  task: TaskDto;
  viewerTimeZone: string;
  onToggle: (done: boolean) => void;
  onDelete: () => void;
}) {
  const t = useTexts();
  const done = task.status === "done";

  return (
    <aside
      aria-label={t.tasks.details}
      className="sticky top-(--banner) flex h-(--screen) w-[360px] flex-none flex-col gap-4 overflow-y-auto border-l border-hairline bg-surface px-6 pt-6 pb-10 *:fade-in wide:w-[clamp(360px,27vw,480px)]"
    >
      <div className="text-sm text-ink-muted">{t.tasks.details}</div>
      <div className="flex items-start gap-3">
        <span className="mt-1">
          <CheckBox checked={done} label={done ? t.tasks.uncheck : t.tasks.check} onChange={onToggle} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2
            className={`text-xl font-medium break-words ${done ? "text-ink-muted line-through" : ""}`}
          >
            {task.title}
          </h2>
          <div className="flex items-center gap-2 text-sm text-ink-muted">
            <Icon name="calendar" size={16} />
            {t.dates.long(task.dueDate)} · {timeRange(t, task, viewerTimeZone)}
          </div>
        </div>
      </div>

      <DetailRows task={task}>
        {task.focusSeconds > 0 && (
          <DetailRow icon="clock" label={t.tasks.focused}>
            {focusLabel(t, task.focusSeconds)}
          </DetailRow>
        )}
      </DetailRows>
      <TaskNotes task={task} />
      <Subtasks task={task} />

      <div className="flex flex-wrap gap-2">
        <StartButton task={task} className={action} />
        <Link href={`/tasks/${task.id}/edit`} scroll={false} data-changes="" className={`${action} bg-track`}>
          <Icon name="pencil" size={16} /> {t.common.edit}
        </Link>
        <button type="button" onClick={onDelete} data-changes="" className={`${action} text-danger hover:bg-track`}>
          <Icon name="trash" size={16} /> {t.common.delete}
        </button>
      </div>
    </aside>
  );
}
