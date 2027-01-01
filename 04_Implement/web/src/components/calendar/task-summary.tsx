"use client";

import Link from "next/link";
import { reminderLabel, timeRange } from "@/components/tasks/task-format";
import { StartButton } from "@/components/tasks/task-timer";
import { Icon } from "@/components/ui/icons";
import { useSettings } from "@/hooks/use-account";
import { useTexts } from "@/i18n/use-texts";
import { taskDay } from "@/lib/calendar";
import type { TaskDto } from "@/server/dtos/task";
import { blockColors } from "./block-colors";

const action = "inline-flex h-11 items-center gap-2 rounded-lg px-4 text-sm font-medium";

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
  const t = useTexts();
  const ownHour = useSettings().data?.settings.allDayReminderTime;
  const rows = [
    [t.tasks.label, task.label?.name ?? t.tasks.noLabel],
    [t.tasks.priority, t.tasks.priorities[task.priority]],
    [t.tasks.lead, reminderLabel(t, task, readOnly ? undefined : ownHour)],
  ];
  return (
    <>
      <div className="flex items-start gap-3">
        {/* As high as the first line beside it. */}
        <span aria-hidden="true" className="grid h-[1lh] flex-none place-items-center text-lg">
          <span className="size-3 rounded-sm shadow-[inset_0_0_0_1px_var(--outline)]" style={{ background: blockColors(task).background }} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-medium break-words">{task.title}</h2>
          <div className="text-sm text-ink-muted">
            {t.dates.long(taskDay(task, timeZone))} · {timeRange(t, task, timeZone)}
          </div>
        </div>
        <button type="button" aria-label={t.common.close} onClick={onClose} className="-mt-2 -mr-2 grid size-11 flex-none place-items-center">
          <Icon name="close" />
        </button>
      </div>
      <dl className="mt-2 mb-3">
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3 border-t border-hairline py-2 text-base">
            <dt className="text-ink-muted">{name}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {!readOnly && (
        <div className="flex flex-wrap gap-2">
          <StartButton task={task} className={action} />
          <Link href={`/tasks/${task.id}/edit`} scroll={false} data-changes="" className={`${action} bg-track`}>
            <Icon name="pencil" size={16} /> {t.common.edit}
          </Link>
          <button type="button" onClick={onDelete} data-changes="" className={`${action} text-danger`}>
            <Icon name="trash" size={16} /> {t.common.delete}
          </button>
        </div>
      )}
    </>
  );
}
