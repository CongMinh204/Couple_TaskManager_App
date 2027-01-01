"use client";

import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icons";
import { useSettings } from "@/hooks/use-account";
import { useToggleSubtask } from "@/hooks/use-tasks";
import { useTexts } from "@/i18n/use-texts";
import type { TaskDto } from "@/server/dtos/task";
import { CheckBox, LabelTag, PriorityChip } from "./task-bits";
import { focusLabel, reminderLabel, repeatLabel } from "./task-format";

const heading = "text-sm text-ink-muted";

export function DetailRow({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-t border-hairline py-3">
      <span className="grid w-5 flex-none place-items-center text-ink-muted">
        <Icon name={icon} />
      </span>
      <span className="flex-1">{label}</span>
      <span className="text-right text-base text-ink-muted">{children}</span>
    </div>
  );
}

/** SC-04 field 3. Whether a task is private is only told to its owner. */
export function DetailRows({ task, readOnly = false, children }: { task: TaskDto; readOnly?: boolean; children?: ReactNode }) {
  const t = useTexts();
  const ownHour = useSettings().data?.settings.allDayReminderTime;
  return (
    <div className="border-b border-hairline">
      <DetailRow icon="flag" label={t.tasks.priority}>
        <PriorityChip priority={task.priority} />
      </DetailRow>
      <DetailRow icon="tag" label={t.tasks.label}>
        {task.label ? <LabelTag label={task.label} /> : t.tasks.noLabel}
      </DetailRow>
      <DetailRow icon="bell" label={t.tasks.lead}>
        {reminderLabel(t, task, readOnly ? undefined : ownHour)}
      </DetailRow>
      <DetailRow icon="repeat" label={t.tasks.repeat}>
        {repeatLabel(t, task.recurrence)}
      </DetailRow>
      {!readOnly && (
        <DetailRow icon="lock" label={t.tasks.private}>
          {task.isPrivate ? t.tasks.on : t.tasks.off}
        </DetailRow>
      )}
      {children}
    </div>
  );
}

/** SC-04 field 4. */
export function TaskNotes({ task }: { task: TaskDto }) {
  const t = useTexts();
  if (!task.notes) return null;
  return (
    <section>
      <h3 className={heading}>{t.tasks.notes}</h3>
      <p className="mt-1 wrap-break-word whitespace-pre-wrap">{task.notes}</p>
    </section>
  );
}

/** SC-04 field 5 (UC-10); `dense` as in the popup. */
export function Subtasks({ task, readOnly = false, dense = false }: { task: TaskDto; readOnly?: boolean; dense?: boolean }) {
  const t = useTexts();
  const toggle = useToggleSubtask(task.id);
  if (!task.subtasks.length) return null;
  return (
    <section>
      <h3 className={heading}>
        {t.tasks.subtasksDone(task.subtasks.filter((s) => s.isDone).length, task.subtasks.length)}
      </h3>
      <ul>
        {task.subtasks.map((s) => (
          <li key={s.id} className={`flex items-center gap-3 ${dense ? "py-1" : "py-2"}`}>
            <CheckBox
              part
              checked={s.isDone}
              disabled={readOnly}
              label={s.title}
              onChange={(isDone) => toggle.mutate({ subtaskId: s.id, isDone })}
            />
            <span className={`min-w-0 wrap-break-word ${s.isDone ? "text-ink-muted line-through" : ""}`}>{s.title}</span>
          </li>
        ))}
      </ul>
      {toggle.isError && (
        <p role="alert" className="text-sm text-danger">
          {t.messages.MSG21}
        </p>
      )}
    </section>
  );
}

/** SC-04 field 6. */
export function FocusedTime({ task }: { task: TaskDto }) {
  const t = useTexts();
  return (
    <section className="flex items-center gap-3 rounded-xl border border-hairline bg-surface p-3">
      <span className="grid size-10 flex-none place-items-center rounded-lg bg-highlight">
        <Icon name="timer" />
      </span>
      <div>
        <div className="text-sm text-ink-muted">{t.tasks.timeFocused}</div>
        <b className="text-lg font-medium">{focusLabel(t, task.focusSeconds)}</b>
      </div>
    </section>
  );
}
