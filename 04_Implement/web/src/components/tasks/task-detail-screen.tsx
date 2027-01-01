"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { useSession } from "@/hooks/use-account";
import { useSetTaskDone, useTask } from "@/hooks/use-tasks";
import { useTexts } from "@/i18n/use-texts";
import { isGone } from "@/lib/error-text";
import { useDeleteTask } from "./delete-task";
import { usePendingDeletes } from "./pending-deletes";
import { CheckBox } from "./task-bits";
import { DetailRows, FocusedTime, Subtasks, TaskNotes } from "./task-details";
import { timeRange } from "./task-format";
import { StartButton } from "./task-timer";

const action = "flex h-11 items-center justify-center gap-2 rounded-lg font-medium";

/** SC-04 Task Details (UC-09) as a page: phones, and an address that was opened directly. Read-only for the partner (BR-04). */
export function TaskDetailScreen({ id }: { id: string }) {
  const t = useTexts();
  const router = useRouter();
  const session = useSession();
  const { data: task, isPending, error } = useTask(id);
  const setDone = useSetTaskDone();
  const { isHidden } = usePendingDeletes();
  const del = useDeleteTask(() => router.push("/tasks"));

  const me = session.data;
  const readOnly = !task || !me || task.ownerId !== me.id;
  const done = task?.status === "done";

  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4 pt-[calc(var(--clock)+4px+var(--under))] pb-8 min-[880px]:pt-6">
      <button
        type="button"
        onClick={() => router.back()}
        aria-label={t.common.back}
        className="-ml-2 grid size-10 place-items-center rounded-lg hover:bg-track"
      >
        <Icon name="back" />
      </button>

      {isPending && <p className="late py-6 text-center text-base text-ink-muted">{t.common.loading}</p>}
      {(error || (task && isHidden(task))) && (
        <p className="rounded-xl bg-sidebar p-4 text-base text-ink-muted">
          {error && !isGone(error) ? t.tasks.notLoaded : t.tasks.gone} <Link href="/tasks" className="font-medium text-ink underline">{t.tasks.toToday}</Link>
        </p>
      )}

      {task && !isHidden(task) && (
        <div className="rise flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="mt-1">
              <CheckBox
                checked={done}
                disabled={readOnly}
                label={done ? t.tasks.uncheck : t.tasks.check}
                onChange={(checked) => setDone.mutate({ id: task.id, done: checked })}
              />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h1
                className={`text-xl font-medium wrap-break-word ${done ? "text-ink-muted line-through" : ""}`}
              >
                {task.title}
              </h1>
              <div className="flex items-center gap-2 text-sm text-ink-muted">
                <Icon name="calendar" size={16} />
                {t.dates.long(task.dueDate)} · {timeRange(t, task, me?.timeZone ?? "UTC")}
              </div>
            </div>
          </div>

          <DetailRows task={task} readOnly={readOnly} />
          <TaskNotes task={task} />
          <Subtasks task={task} readOnly={readOnly} />
          <FocusedTime task={task} />

          {setDone.isError && (
            <p role="alert" className="text-center text-base text-danger">
              {t.messages.MSG21}
            </p>
          )}

          {!readOnly && (
            <div className="flex gap-2">
              <StartButton task={task} className={`${action} flex-[1.4_1_0]`} />
              <Link href={`/tasks/${task.id}/edit`} scroll={false} data-changes="" className={`${action} flex-1 bg-track`}>
                <Icon name="pencil" size={16} /> {t.common.edit}
              </Link>
              <button type="button" onClick={() => del.request(task)} data-changes="" className={`${action} flex-1 text-danger hover:bg-track`}>
                <Icon name="trash" size={16} /> {t.common.delete}
              </button>
            </div>
          )}
        </div>
      )}
      {del.dialog}
    </main>
  );
}
