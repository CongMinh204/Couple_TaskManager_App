"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icons";
import { useToggleSubtask } from "@/hooks/use-tasks";
import type { TaskDto } from "@/server/dtos/task";
import { CheckBox, LabelTag, PriorityChip } from "./task-bits";
import { focusLabel, leadLabel, longDate, repeatLabel, timeRange } from "./task-format";

function Row({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-t border-hairline px-1 py-[11px]">
      <span className="text-ink-muted">
        <Icon name={icon} />
      </span>
      <span className="flex-1">{label}</span>
      <span className="text-right text-sm text-ink-muted">{children}</span>
    </div>
  );
}

const heading = "text-[13px] font-semibold text-ink-muted";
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
  const toggle = useToggleSubtask(task.id);
  const done = task.status === "done";

  return (
    <aside
      aria-label="Chi tiết việc"
      className="sticky top-0 flex h-dvh w-[380px] flex-none flex-col gap-3.5 overflow-y-auto border-l border-hairline bg-surface px-6 pt-7 pb-10"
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

      <div className="border-b border-hairline">
        <Row icon="flag" label="Ưu tiên">
          <PriorityChip priority={task.priority} />
        </Row>
        <Row icon="tag" label="Nhãn">
          {task.label ? <LabelTag label={task.label} /> : "Không có"}
        </Row>
        <Row icon="bell" label="Nhắc trước">
          {leadLabel(task.leadMinutes)}
        </Row>
        <Row icon="repeat" label="Lặp lại">
          {repeatLabel(task.recurrence)}
        </Row>
        <Row icon="lock" label="Riêng tư">
          {task.isPrivate ? "Bật" : "Tắt"}
        </Row>
        {task.focusSeconds > 0 && (
          <Row icon="clock" label="Đã tập trung">
            {focusLabel(task.focusSeconds)}
          </Row>
        )}
      </div>

      {task.notes && (
        <section>
          <h3 className={heading}>Ghi chú</h3>
          <p className="mt-1.5 break-words whitespace-pre-wrap">{task.notes}</p>
        </section>
      )}

      {task.subtasks.length > 0 && (
        <section>
          <h3 className={heading}>
            Việc con {task.subtasks.filter((s) => s.isDone).length}/{task.subtasks.length}
          </h3>
          <ul>
            {task.subtasks.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-0.5 py-2">
                <CheckBox
                  checked={s.isDone}
                  label={s.title}
                  onChange={(isDone) => toggle.mutate({ subtaskId: s.id, isDone })}
                />
                <span className={`min-w-0 break-words ${s.isDone ? "text-ink-muted line-through" : ""}`}>{s.title}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <Link href={`/timer?task=${task.id}`} className={`${action} bg-ink text-paper`}>
          <Icon name="play" size={16} /> Bắt đầu
        </Link>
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
