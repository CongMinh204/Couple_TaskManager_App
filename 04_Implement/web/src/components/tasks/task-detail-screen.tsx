"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { message } from "@/constants/messages";
import { useSession } from "@/hooks/use-account";
import { useSetTaskDone, useTask, useToggleSubtask } from "@/hooks/use-tasks";
import { useDeleteTask } from "./delete-task";
import { usePendingDeletes } from "./pending-deletes";
import { CheckBox, LabelTag, PriorityChip } from "./task-bits";
import { focusLabel, leadLabel, longDate, repeatLabel, timeRange } from "./task-format";

const card = "rounded-[10px] border border-hairline bg-surface";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-t border-hairline px-3.5 py-[11px] first:border-t-0">
      <span className="flex-1 text-ink-muted">{label}</span>
      <span className="text-right text-sm">{children}</span>
    </div>
  );
}

/** SC-04 Task Details (UC-09). Read-only for the partner (BR-04). */
export function TaskDetailScreen({ id }: { id: string }) {
  const router = useRouter();
  const session = useSession();
  const task = useTask(id);
  const setDone = useSetTaskDone();
  const toggle = useToggleSubtask(id);
  const { isHidden } = usePendingDeletes();
  const del = useDeleteTask(() => router.push("/tasks"));

  const t = task.data;
  const me = session.data;
  const readOnly = !t || !me || t.ownerId !== me.id;
  const viewerTz = me?.timeZone ?? "UTC";

  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-3.5 px-[18px] pt-6 pb-10">
      <div className="flex items-center">
        <button type="button" onClick={() => router.back()} aria-label="Quay lại" className="grid size-10 place-items-center rounded-lg hover:bg-track">
          <Icon name="back" />
        </button>
      </div>

      {task.isPending && <p className="text-sm text-ink-muted">Đang tải…</p>}
      {(task.isError || (t && isHidden(t))) && (
        <p className="rounded-[10px] border border-dashed border-hairline p-4 text-sm text-ink-muted">
          Việc này không còn nữa. <Link href="/tasks" className="font-semibold text-ink underline">Về Hôm nay</Link>
        </p>
      )}

      {t && !isHidden(t) && (
        <>
          <div className="flex items-start gap-3">
            <span className="mt-[7px]">
              <CheckBox
                checked={t.status === "done"}
                disabled={readOnly}
                label={t.status === "done" ? "Bỏ đánh dấu xong" : "Đánh dấu xong"}
                onChange={(done) => setDone.mutate({ id: t.id, done })}
              />
            </span>
            <div className="flex-1">
              <h1 className={`text-[24px] leading-tight font-bold ${t.status === "done" ? "text-ink-muted line-through" : ""}`}>{t.title}</h1>
              <p className="mt-1 text-sm text-ink-muted">
                {longDate(t.dueDate)} · {timeRange(t, viewerTz)}
              </p>
            </div>
          </div>

          <section className={card} aria-label="Thuộc tính">
            <Row label="Ưu tiên"><PriorityChip priority={t.priority} /></Row>
            <Row label="Nhãn">{t.label ? <LabelTag label={t.label} /> : "Không có"}</Row>
            <Row label="Nhắc trước">{leadLabel(t.leadMinutes)}</Row>
            <Row label="Lặp lại">{repeatLabel(t.recurrence)}</Row>
            {!readOnly && <Row label="Riêng tư">{t.isPrivate ? "Bật" : "Tắt"}</Row>}
          </section>

          {t.notes && (
            <section>
              <h2 className="px-1 pb-1.5 text-[13px] font-semibold text-ink-muted">Ghi chú</h2>
              <p className={`${card} px-3.5 py-3 text-sm whitespace-pre-wrap`}>{t.notes}</p>
            </section>
          )}

          {t.subtasks.length > 0 && (
            <section>
              <h2 className="px-1 pb-1.5 text-[13px] font-semibold text-ink-muted">
                Việc con {t.subtasks.filter((s) => s.isDone).length}/{t.subtasks.length}
              </h2>
              <ul className={card}>
                {t.subtasks.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 border-t border-hairline px-3.5 py-2.5 first:border-t-0">
                    <CheckBox
                      checked={s.isDone}
                      disabled={readOnly}
                      label={s.title}
                      onChange={(isDone) => toggle.mutate({ subtaskId: s.id, isDone })}
                    />
                    <span className={`text-sm ${s.isDone ? "text-ink-muted line-through" : ""}`}>{s.title}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={card}>
            <Row label="Thời gian đã tập trung">{focusLabel(t.focusSeconds)}</Row>
          </section>

          {(setDone.isError || toggle.isError) && (
            <p role="alert" className="text-center text-sm text-danger">{message("MSG21")}</p>
          )}

          {!readOnly && (
            <div className="flex gap-2">
              <Link href={`/timer?task=${t.id}`} className="flex h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-ink font-semibold text-paper">
                <Icon name="play" size={18} /> Bắt đầu
              </Link>
              <Link href={`/tasks/${t.id}/edit`} scroll={false} className="flex h-[46px] flex-1 items-center justify-center rounded-lg bg-track font-semibold">
                Sửa
              </Link>
              <div className="flex-1">
                <Button variant="danger" onClick={() => del.request(t)}>Xóa</Button>
              </div>
            </div>
          )}
        </>
      )}
      {del.dialog}
    </main>
  );
}
