"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icons";
import { message } from "@/constants/messages";
import { useLabelMutations, useLabels } from "@/hooks/use-tasks";
import type { LabelDto } from "@/server/dtos/task";
import { ApiClientError } from "@/services/api-client";
import { LABEL_COLORS, labelSchema, type LabelColor } from "@/shared/label-schema";
import { labelColor } from "@/components/tasks/task-format";

type Editing = { id?: string; name: string; color: LabelColor };

function errorText(err: unknown): string {
  if (err instanceof ApiClientError && err.error.fields?.name === "DUPLICATE") return "Bạn đã có nhãn tên này.";
  if (err instanceof ApiClientError && err.error.status === 400) return message("MSG02", { field: "tên nhãn" });
  return message("MSG04");
}

/** SC-14 Label Management (UC-12–UC-14). The partner has their own set (BR-06). */
export function LabelsScreen() {
  const router = useRouter();
  const labels = useLabels();
  const { create, update, remove } = useLabelMutations();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<LabelDto | null>(null);

  const open = (e: Editing) => {
    setEditing(e);
    setError(null);
  };
  const save = () => {
    if (!editing) return;
    const parsed = labelSchema.safeParse({ name: editing.name, color: editing.color });
    if (!parsed.success) return setError(message("MSG02", { field: "tên nhãn" }));
    const done = { onSuccess: () => setEditing(null), onError: (e: unknown) => setError(errorText(e)) };
    if (editing.id) update.mutate({ id: editing.id, ...parsed.data }, done);
    else create.mutate(parsed.data, done);
  };

  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-3.5 px-[18px] pt-5 pb-10">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => router.back()} aria-label="Quay lại" className="grid size-10 place-items-center rounded-lg hover:bg-track">
          <Icon name="back" />
        </button>
        <h1 className="flex-1 text-[17px] font-bold">Quản lý nhãn</h1>
        <button
          type="button"
          aria-label="Thêm nhãn"
          onClick={() => open({ name: "", color: "accent" })}
          className="grid size-10 place-items-center rounded-lg bg-ink text-2xl leading-none text-paper"
        >
          +
        </button>
      </div>
      <p className="px-1 text-[13px] text-ink-muted">Nhãn của bạn. Người ấy có bộ nhãn riêng.</p>

      {labels.isPending && <p className="text-sm text-ink-muted">Đang tải…</p>}
      {labels.data?.length === 0 && (
        <p className="rounded-[10px] border border-dashed border-hairline p-4 text-sm text-ink-muted">Chưa có nhãn nào. Bấm + để thêm.</p>
      )}
      {!!labels.data?.length && (
        <ul className="overflow-hidden rounded-[10px] border border-hairline bg-surface">
          {labels.data.map((l) => (
            <li key={l.id} className="flex items-center gap-3 border-t border-hairline pl-3.5 first:border-t-0">
              <span className="size-3 flex-none rounded-full" style={{ background: labelColor(l.color) }} />
              <span className="flex-1 text-sm">{l.name}</span>
              <button
                type="button"
                aria-label={`Sửa ${l.name}`}
                onClick={() => open({ id: l.id, name: l.name, color: l.color as LabelColor })}
                className="grid size-11 place-items-center text-ink"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
                </svg>
              </button>
              <button type="button" aria-label={`Xóa ${l.name}`} onClick={() => setDeleting(l)} className="grid size-11 place-items-center text-danger">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog open={editing !== null} onClose={() => setEditing(null)}>
        {editing && (
          <form
            noValidate
            className="flex flex-col gap-3 text-left"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <h3 className="text-center text-[17px] font-bold">{editing.id ? "Sửa nhãn" : "Thêm nhãn"}</h3>
            <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
              Tên
              <input
                autoFocus
                autoComplete="off"
                value={editing.name}
                maxLength={30}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                aria-invalid={!!error}
                className="h-11 rounded-lg border border-hairline bg-surface px-3 text-[15px] font-normal text-ink outline-none focus:border-ink"
              />
            </label>
            <div role="radiogroup" aria-label="Màu" className="flex gap-3">
              {LABEL_COLORS.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={editing.color === c}
                  aria-label={`Màu ${i + 1}`}
                  onClick={() => setEditing({ ...editing, color: c })}
                  className="grid size-11 place-items-center rounded-full aria-checked:ring-2 aria-checked:ring-ink aria-checked:ring-offset-2 aria-checked:ring-offset-paper"
                >
                  <span className="size-8 rounded-full" style={{ background: labelColor(c) }} />
                </button>
              ))}
            </div>
            {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>Hủy</Button>
              <Button type="submit" disabled={create.isPending || update.isPending}>Lưu</Button>
            </div>
          </form>
        )}
      </ConfirmDialog>

      <ConfirmDialog open={deleting !== null} onClose={() => setDeleting(null)}>
        <h3 className="text-[17px] font-bold">{message("MSG15", { label: deleting?.name ?? "" })}</h3>
        <p className="text-sm text-ink-muted">Các việc đang dùng nhãn này sẽ không còn nhãn.</p>
        {remove.isError && <p role="alert" className="text-[13px] text-danger">{message("MSG04")}</p>}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setDeleting(null)}>Không</Button>
          <Button
            className="!bg-danger !text-paper"
            disabled={remove.isPending}
            onClick={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
          >
            Xóa
          </Button>
        </div>
      </ConfirmDialog>
    </main>
  );
}
