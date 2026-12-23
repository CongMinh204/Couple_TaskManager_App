"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { CancelButton, Popup } from "@/components/ui/popup";
import { message } from "@/constants/messages";
import { useCompletedCount, useDeleteCompletedTasks } from "@/hooks/use-tasks";
import { errorText } from "@/lib/error-text";
import { downloadFile, exportFile, type ExportFormat } from "@/lib/export";
import { localDate } from "@/lib/task-groups";
import { getExport } from "@/services/account";
import { ErrorLine } from "./popup-parts";
import type { PopupProps } from "./settings-popup";

const FORMATS: { value: ExportFormat; label: string; detail: string }[] = [
  { value: "json", label: "JSON", detail: "Một file đầy đủ" },
  { value: "csv", label: "CSV", detail: "Mỗi bảng một file, nén thành .zip" },
];

/** SC-15 (UC-37): the file is made on the device. */
export function ExportPopup({ me: { partner }, timeZone, onClose, say }: PopupProps) {
  const [format, setFormat] = useState<ExportFormat>("json");
  const make = useMutation({
    networkMode: "always",
    mutationFn: async () => exportFile(await getExport(), format, localDate(new Date(), timeZone)),
    onSuccess: (file) => {
      downloadFile(file);
      say(message("MSG17", { file: file.name }));
      onClose();
    },
  });
  return (
    <Popup
      title="Xuất dữ liệu"
      description={`Gồm cả việc riêng tư của bạn, không có dữ liệu của ${partner?.displayName ?? "người ấy"}`}
      onClose={onClose}
      onSave={() => !make.isPending && make.mutate()}
      footer={
        <>
          <CancelButton />
          <Button type="submit" size="popup" disabled={make.isPending}>
            <Icon name="download" size={16} />
            Tải file
          </Button>
        </>
      }
    >
      <div role="radiogroup" aria-label="Định dạng" className="flex flex-col gap-2.5">
        {FORMATS.map(({ value, label, detail }) => (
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
              <b className="block font-semibold">{label}</b>
              <span className="text-[13px] text-ink-muted">{detail}</span>
            </span>
          </button>
        ))}
      </div>
      <ErrorLine>{make.isError && errorText(make.error)}</ErrorLine>
    </Popup>
  );
}

/** UC-36. */
export function CleanPopup({ onClose }: PopupProps) {
  const count = useCompletedCount().data?.count;
  const remove = useDeleteCompletedTasks();
  if (!count) return null;
  return (
    <Popup
      title={`Xóa ${count} việc đã hoàn thành?`}
      description="Không khôi phục được. Thống kê các ngày trước cũng thay đổi theo."
      onClose={onClose}
      footer={
        <>
          <CancelButton>Không</CancelButton>
          <Button variant="red" size="popup" disabled={remove.isPending} onClick={() => remove.mutate(undefined, { onSuccess: onClose })}>
            Xóa {count} việc
          </Button>
        </>
      }
    >
      {remove.isError && <ErrorLine>{errorText(remove.error)}</ErrorLine>}
    </Popup>
  );
}
