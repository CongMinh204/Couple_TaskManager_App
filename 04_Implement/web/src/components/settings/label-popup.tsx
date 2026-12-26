"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import { CancelButton, Popup } from "@/components/ui/popup";
import { useLabelMutations, useLabels } from "@/hooks/use-tasks";
import { useTexts } from "@/i18n/use-texts";
import type { Texts } from "@/i18n/vi";
import { errorText } from "@/lib/error-text";
import type { LabelDto } from "@/server/dtos/task";
import { ApiClientError } from "@/services/api-client";
import { LABEL_COLORS, LABEL_NAME_MAX, labelSchema, type LabelColor } from "@/shared/label-schema";
import { ErrorLine, TextField } from "./popup-parts";
import type { PopupProps } from "./settings-popup";

function saveErrorText(t: Texts, error: unknown): string {
  const { status, fields } = error instanceof ApiClientError ? error.error : {};
  if (fields?.name === "DUPLICATE") return t.settings.popups.labelTaken;
  return status === 400 ? t.messages.MSG02.label : errorText(t, error);
}

/** SC-14 (UC-12 to UC-14): one popup adds a label, changes it, and deletes it after a question. */
function LabelForm({ label, onClose }: { label?: LabelDto; onClose: () => void }) {
  const t = useTexts();
  const { create, update, remove } = useLabelMutations();
  const [name, setName] = useState(label?.name ?? "");
  const [color, setColor] = useState<LabelColor>((label?.color as LabelColor | undefined) ?? LABEL_COLORS[0]);
  const [error, setError] = useState<string>();
  const [asking, setAsking] = useState(false);

  const save = () => {
    const parsed = labelSchema.safeParse({ name, color });
    if (!parsed.success) return setError(t.messages.MSG02.label);
    const then = { onSuccess: onClose, onError: (e: unknown) => setError(saveErrorText(t, e)) };
    if (label) update.mutate({ id: label.id, ...parsed.data }, then);
    else create.mutate(parsed.data, then);
  };

  if (label && asking) {
    return (
      <Popup
        key="ask"
        title={t.messages.MSG15(label.name)}
        description={t.settings.popups.deleteLabelWords}
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" size="popup" onClick={() => setAsking(false)}>
              {t.common.no}
            </Button>
            <Button variant="red" size="popup" disabled={remove.isPending} onClick={() => remove.mutate(label.id, { onSuccess: onClose })}>
              {t.common.delete}
            </Button>
          </>
        }
      >
        {remove.isError && <ErrorLine>{errorText(t, remove.error)}</ErrorLine>}
      </Popup>
    );
  }
  return (
    <Popup
      key="form"
      title={label ? t.settings.editLabel : t.settings.addLabel}
      onClose={onClose}
      onSave={save}
      footer={
        <>
          {label && (
            <Button variant="danger" size="popup" className="mr-auto" onClick={() => setAsking(true)}>
              {t.settings.popups.deleteLabel}
            </Button>
          )}
          <CancelButton />
          <Button type="submit" size="popup" disabled={create.isPending || update.isPending}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <TextField
        label={t.settings.popups.labelName}
        data-focus={label ? undefined : true}
        maxLength={LABEL_NAME_MAX}
        value={name}
        aria-invalid={!!error}
        onChange={(e) => {
          setName(e.target.value);
          setError(undefined);
        }}
      />
      <div className="mt-3.5">
        <ColorPicker value={color} onChange={setColor} />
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
