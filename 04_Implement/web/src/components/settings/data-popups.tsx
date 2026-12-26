"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { CancelButton, Popup } from "@/components/ui/popup";
import { useCompletedCount, useDeleteCompletedTasks } from "@/hooks/use-tasks";
import { useTexts } from "@/i18n/use-texts";
import { errorText } from "@/lib/error-text";
import { downloadFile, exportFile, type ExportFormat } from "@/lib/export";
import { localDate } from "@/lib/task-groups";
import { getExport } from "@/services/account";
import { ErrorLine } from "./popup-parts";
import type { PopupProps } from "./settings-popup";

const FORMATS: ExportFormat[] = ["json", "csv"];

/** SC-15 (UC-37): the file is made on the device. */
export function ExportPopup({ me: { partner }, timeZone, onClose, say }: PopupProps) {
  const t = useTexts();
  const [format, setFormat] = useState<ExportFormat>("json");
  const make = useMutation({
    networkMode: "always",
    mutationFn: async () => exportFile(await getExport(), format, localDate(new Date(), timeZone)),
    onSuccess: (file) => {
      downloadFile(file);
      say(t.messages.MSG17(file.name));
      onClose();
    },
  });
  return (
    <Popup
      title={t.settings.export}
      description={t.settings.popups.exportWords(partner?.displayName)}
      onClose={onClose}
      onSave={() => !make.isPending && make.mutate()}
      footer={
        <>
          <CancelButton />
          <Button type="submit" size="popup" disabled={make.isPending}>
            <Icon name="download" size={16} />
            {t.settings.popups.download}
          </Button>
        </>
      }
    >
      <div role="radiogroup" aria-label={t.settings.popups.format} className="flex flex-col gap-2.5">
        {FORMATS.map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={format === value}
            onClick={() => setFormat(value)}
            className="group flex gap-3 rounded-[10px] border border-outline p-[13px] text-left aria-checked:border-ink aria-checked:shadow-[inset_0_0_0_1px_var(--ink)]"
          >
            <span className="mt-0.5 size-[18px] flex-none rounded-full border-[1.5px] border-ink-muted group-aria-checked:border-[6px] group-aria-checked:border-ink" />
            <span>
              <b className="block font-semibold">{value.toUpperCase()}</b>
              <span className="text-[13px] text-ink-muted">{t.settings.popups.formats[value]}</span>
            </span>
          </button>
        ))}
      </div>
      <ErrorLine>{make.isError && errorText(t, make.error)}</ErrorLine>
    </Popup>
  );
}

/** UC-36. */
export function CleanPopup({ onClose }: PopupProps) {
  const t = useTexts();
  const count = useCompletedCount().data?.count;
  const remove = useDeleteCompletedTasks();
  if (!count) return null;
  return (
    <Popup
      title={t.settings.popups.deleteDone(count)}
      description={t.settings.popups.deleteDoneWords}
      onClose={onClose}
      footer={
        <>
          <CancelButton>{t.common.no}</CancelButton>
          <Button variant="red" size="popup" disabled={remove.isPending} onClick={() => remove.mutate(undefined, { onSuccess: onClose })}>
            {t.settings.popups.deleteDoneButton(count)}
          </Button>
        </>
      }
    >
      {remove.isError && <ErrorLine>{errorText(t, remove.error)}</ErrorLine>}
    </Popup>
  );
}
