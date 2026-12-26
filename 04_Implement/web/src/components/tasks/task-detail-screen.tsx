"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { message } from "@/constants/messages";
import { useSession } from "@/hooks/use-account";
import { useSetTaskDone, useTask } from "@/hooks/use-tasks";
import { useDeleteTask } from "./delete-task";
import { usePendingDeletes } from "./pending-deletes";
import { CheckBox } from "./task-bits";
import { DetailRows, FocusedTime, Subtasks, TaskNotes } from "./task-details";
import { longDate, timeRange } from "./task-format";
import { StartButton } from "./task-timer";

const action = "flex h-[46px] items-center justify-center gap-1.5 rounded-lg font-semibold";

/** SC-04 Task Details (UC-09) as a page: phones, and an address that was opened directly. Read-only for the partner (BR-04). */
export function TaskDetailScreen({ id }: { id: string }) {
  const router = useRouter();
  const session = useSession();
  const task = useTask(id);
  const setDone = useSetTaskDone();
  const { isHidden } = usePendingDeletes();
  const del = useDeleteTask(() => router.push("/tasks"));

  const t = task.data;
  const me = session.data;
  const readOnly = !t || !me || t.ownerId !== me.id;
  const done = t?.status === "done";

  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-3.5 px-[18px] pt-[calc(var(--clock)+4px)] pb-9 min-[880px]:pt-7">
      <button
        type="button"
        onClick={() => router.back()}
        aria-label="Quay lại"
        className="-ml-2 grid size-10 place-items-center rounded-lg hover:bg-track"
      >
        <Icon name="back" />
      </button>

      {task.isPending && <p className="late text-sm text-ink-muted">Đang tải…</p>}
      {(task.isError || (t && isHidden(t))) && (
        <p className="rounded-[10px] border border-dashed border-hairline p-4 text-sm text-ink-muted">
          Việc này không còn nữa. <Link href="/tasks" className="font-semibold text-ink underline">Về Hôm nay</Link>
        </p>
      )}

      {t && !isHidden(t) && (
        <div className="rise flex flex-col gap-3.5">
          <div className="flex items-start gap-3">
            <span className="mt-[7px]">
              <CheckBox
                checked={done}
                disabled={readOnly}
                label={done ? "Bỏ đánh dấu xong" : "Đánh dấu xong"}
                onChange={(checked) => setDone.mutate({ id: t.id, done: checked })}
              />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1
                className={`text-[26px] leading-[1.2] font-bold tracking-[-0.02em] wrap-break-word ${done ? "text-ink-muted line-through" : ""}`}
              >
                {t.title}
              </h1>
              <div className="flex items-center gap-1.5 text-[13px] text-ink-muted">
                <Icon name="calendar" size={16} />
                {longDate(t.dueDate)} · {timeRange(t, me?.timeZone ?? "UTC")}
              </div>
            </div>
          </div>

          <DetailRows task={t} readOnly={readOnly} />
          <TaskNotes task={t} />
          <Subtasks task={t} readOnly={readOnly} />
          <FocusedTime task={t} />

          {setDone.isError && (
            <p role="alert" className="text-center text-sm text-danger">
              {message("MSG21")}
            </p>
          )}

          {!readOnly && (
            <div className="flex gap-2">
              <StartButton task={t} className={`${action} flex-[1.4_1_0]`} />
              <Link href={`/tasks/${t.id}/edit`} scroll={false} className={`${action} flex-1 bg-track`}>
                <Icon name="pencil" size={16} /> Sửa
              </Link>
              <button type="button" onClick={() => del.request(t)} className={`${action} flex-1 text-danger hover:bg-track`}>
                <Icon name="trash" size={16} /> Xóa
              </button>
            </div>
          )}
        </div>
      )}
      {del.dialog}
    </main>
  );
}
