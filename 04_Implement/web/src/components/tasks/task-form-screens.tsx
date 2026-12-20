"use client";

import { message } from "@/constants/messages";
import { useSession, useSettings } from "@/hooks/use-account";
import { useTask } from "@/hooks/use-tasks";
import { localDate } from "@/lib/task-groups";
import { emptyForm, formFromTask, TaskForm } from "./task-form";

const loading = <p className="p-6 text-center text-sm text-ink-muted">Đang tải…</p>;

/** UC-05: date defaults to today (or the calendar day, UC-17), lead time to the Settings default. */
export function NewTaskScreen({ date }: { date?: string }) {
  const session = useSession();
  const settings = useSettings();
  if (!session.data || !settings.data) return loading;
  const due = date ?? localDate(new Date(), session.data.timeZone);
  return <TaskForm initial={emptyForm(due, settings.data.settings.defaultLeadMinutes)} />;
}

/** UC-06: only the owner edits. */
export function EditTaskScreen({ id }: { id: string }) {
  const session = useSession();
  const task = useTask(id);
  if (task.isError) return <p className="p-6 text-center text-sm text-ink-muted">Việc này không còn nữa.</p>;
  if (!session.data || !task.data) return loading;
  if (task.data.ownerId !== session.data.id) return <p className="p-6 text-center text-sm text-ink-muted">{message("MSG18")}</p>;
  return <TaskForm key={task.data.id} task={task.data} initial={formFromTask(task.data, session.data.timeZone)} />;
}
