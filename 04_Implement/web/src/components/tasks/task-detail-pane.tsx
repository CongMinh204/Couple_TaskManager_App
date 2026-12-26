"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import type { TaskDto } from "@/server/dtos/task";
import { CheckBox } from "./task-bits";
import { DetailRow, DetailRows, Subtasks, TaskNotes } from "./task-details";
import { focusLabel, longDate, timeRange } from "./task-format";
import { StartButton } from "./task-timer";

const action = "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold";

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
  const done = task.status === "done";

  return (
    <aside
      aria-label="Chi tiết việc"
      className="sticky top-0 flex h-dvh w-[360px] flex-none flex-col gap-3.5 overflow-y-auto border-l border-hairline bg-surface px-6 pt-7 pb-10 *:fade-in wide:w-[clamp(360px,27vw,480px)]"
    >
      <div className="text-[13px] text-ink-muted">Chi tiết việc</div>
      <div className="flex items-start gap-3">
        <span className="mt-1.5">
          <CheckBox checked={done} label={done ? "Bỏ đánh dấu xong" : "Đánh dấu xong"} onChange={onToggle} />
        </span>
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2
            className={`text-2xl leading-[1.2] font-bold tracking-[-0.02em] break-words ${done ? "text-ink-muted line-through" : ""}`}
          >
            {task.title}
          </h2>
          <div className="flex items-center gap-1.5 text-[13px] text-ink-muted">
            <Icon name="calendar" size={16} />
            {longDate(task.dueDate)} · {timeRange(task, viewerTimeZone)}
          </div>
        </div>
      </div>

      <DetailRows task={task}>
        {task.focusSeconds > 0 && (
          <DetailRow icon="clock" label="Đã tập trung">
            {focusLabel(task.focusSeconds)}
          </DetailRow>
        )}
      </DetailRows>
      <TaskNotes task={task} />
      <Subtasks task={task} />

      <div className="flex flex-wrap gap-2">
        <StartButton task={task} className={action} />
        <Link href={`/tasks/${task.id}/edit`} scroll={false} className={`${action} bg-track`}>
          <Icon name="pencil" size={16} /> Sửa
        </Link>
        <button type="button" onClick={onDelete} className={`${action} text-danger hover:bg-track`}>
          <Icon name="trash" size={16} /> Xóa
        </button>
      </div>
    </aside>
  );
}
