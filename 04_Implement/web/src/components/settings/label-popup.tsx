"use client";

import { useState } from "react";
import { labelColor } from "@/components/tasks/task-format";
import { Button } from "@/components/ui/button";
import { CancelButton, Popup } from "@/components/ui/popup";
import { message } from "@/constants/messages";
import { useLabelMutations, useLabels } from "@/hooks/use-tasks";
import { errorText } from "@/lib/error-text";
import type { LabelDto } from "@/server/dtos/task";
import { ApiClientError } from "@/services/api-client";
import { LABEL_COLORS, LABEL_NAME_MAX, labelSchema, type LabelColor } from "@/shared/label-schema";
import { ErrorLine, TextField } from "./popup-parts";
import type { PopupProps } from "./settings-popup";

const NAMELESS = message("MSG02", { field: "tên nhãn" });

function saveErrorText(error: unknown): string {
  const { status, fields } = error instanceof ApiClientError ? error.error : {};
  if (fields?.name === "DUPLICATE") return "Bạn đã có nhãn tên này.";
  return status === 400 ? NAMELESS : errorText(error);
}

/** SC-14 (UC-12 to UC-14): one popup adds a label, changes it, and deletes it after a question. */
function LabelForm({ label, onClose }: { label?: LabelDto; onClose: () => void }) {
  const { create, update, remove } = useLabelMutations();
  const [name, setName] = useState(label?.name ?? "");
  const [color, setColor] = useState<LabelColor>((label?.color as LabelColor | undefined) ?? LABEL_COLORS[0]);
  const [error, setError] = useState<string>();
  const [asking, setAsking] = useState(false);

  const save = () => {
    const parsed = labelSchema.safeParse({ name, color });
    if (!parsed.success) return setError(NAMELESS);
    const then = { onSuccess: onClose, onError: (e: unknown) => setError(saveErrorText(e)) };
    if (label) update.mutate({ id: label.id, ...parsed.data }, then);
    else create.mutate(parsed.data, then);
  };

  if (label && asking) {
    return (
      <Popup
        key="ask"
        title={message("MSG15", { label: label.name })}
        description="Các việc đang dùng nhãn này sẽ không còn nhãn."
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" size="popup" onClick={() => setAsking(false)}>
              Không
            </Button>
            <Button variant="red" size="popup" disabled={remove.isPending} onClick={() => remove.mutate(label.id, { onSuccess: onClose })}>
              Xóa
            </Button>
          </>
        }
      >
        {remove.isError && <ErrorLine>{errorText(remove.error)}</ErrorLine>}
      </Popup>
    );
  }
  return (
    <Popup
      key="form"
      title={label ? "Sửa nhãn" : "Thêm nhãn"}
      onClose={onClose}
      onSave={save}
      footer={
        <>
          {label && (
            <Button variant="danger" size="popup" className="mr-auto" onClick={() => setAsking(true)}>
              Xóa nhãn
            </Button>
          )}
          <CancelButton />
          <Button type="submit" size="popup" disabled={create.isPending || update.isPending}>
            Lưu
          </Button>
        </>
      }
    >
      <TextField
        label="Tên nhãn"
        data-focus={label ? undefined : true}
        maxLength={LABEL_NAME_MAX}
        value={name}
        aria-invalid={!!error}
        onChange={(e) => {
          setName(e.target.value);
          setError(undefined);
        }}
      />
      <div className="mt-4 flex flex-col gap-2.5">
        <span className="text-[13px] font-semibold text-ink-muted">Màu</span>
        <div role="radiogroup" aria-label="Màu" className="flex gap-3.5 p-1">
          {LABEL_COLORS.map((c, i) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={`Màu ${i + 1}`}
              onClick={() => setColor(c)}
              style={{ background: labelColor(c) }}
              className="size-8 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ink)_18%,transparent)] aria-checked:shadow-[0_0_0_2px_var(--paper),0_0_0_4px_var(--ink)]"
            />
          ))}
        </div>
      </div>
      <ErrorLine>{error}</ErrorLine>
    </Popup>
  );
}

/** `id` is the label's, or "new". */
export function LabelPopup({ id, onClose }: PopupProps & { id: string }) {
  const labels = useLabels().data;
  // Kept while it is open: once deleted, the label is gone from the list before the popup is.
  const [label, setLabel] = useState<LabelDto>();
  const found = label ?? labels?.find((l) => l.id === id);
  if (found && !label) setLabel(found);
  return id === "new" || found ? <LabelForm label={found} onClose={onClose} /> : null;
}
