"use client";

import Link from "next/link";
import { leadLabel, longDate, PRIORITY_LABELS, timeRange } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { taskDay } from "@/lib/calendar";
import type { TaskDto } from "@/server/dtos/task";
import { blockColors } from "./block-colors";

const action = "inline-flex h-11 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold";

/** A task picked in the week or 3-day grid (boards "bấm vào việc"). The partner's tasks have no buttons (BR-04). */
export function TaskSummary({
  task,
  timeZone,
  readOnly,
  onClose,
  onDelete,
}: {
  task: TaskDto;
  timeZone: string;
  readOnly: boolean;
  onClose: () => void;
  onDelete: () => void;
}) {
  const rows = [
    ["Nhãn", task.label?.name ?? "Không có"],
    ["Ưu tiên", PRIORITY_LABELS[task.priority]],
    ["Nhắc trước", leadLabel(task.leadMinutes)],
  ];
  return (
    <>
      <div className="flex items-start gap-2.5">
        <span
          aria-hidden="true"
          className="mt-[5px] size-3.5 flex-none rounded shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ink)_40%,transparent)]"
          style={{ background: blockColors(task).background }}
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-[18px] leading-[1.3] font-bold break-words">{task.title}</h2>
          <div className="text-[13px] text-ink-muted">
            {longDate(taskDay(task, timeZone))} · {timeRange(task, timeZone)}
          </div>
        </div>
        <button type="button" aria-label="Đóng" onClick={onClose} className="-mt-2.5 -mr-2.5 grid size-11 flex-none place-items-center">
          <Icon name="close" size={18} />
        </button>
      </div>
      <dl className="mt-2.5 mb-3">
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3 border-t border-hairline py-2 text-[14px]">
            <dt className="text-ink-muted">{name}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {!readOnly && (
        <div className="flex flex-wrap gap-1.5">
          <Link href={`/timer?task=${task.id}`} className={`${action} bg-ink text-paper`}>
            <Icon name="play" size={16} /> Bắt đầu
          </Link>
          <Link href={`/tasks/${task.id}/edit`} scroll={false} className={`${action} bg-track`}>
            <Icon name="pencil" size={16} /> Sửa
          </Link>
          <button type="button" onClick={onDelete} className={`${action} text-danger`}>
            <Icon name="trash" size={16} /> Xóa
          </button>
        </div>
      )}
    </>
  );
}
