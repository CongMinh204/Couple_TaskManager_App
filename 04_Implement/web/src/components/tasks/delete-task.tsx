"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useTexts } from "@/i18n/use-texts";
import type { TaskDto } from "@/server/dtos/task";
import { usePendingDeletes } from "./pending-deletes";

/**
 * UC-08: a single task goes straight behind the Undo bar; a recurring one first asks
 * "Chỉ lần này / Cả chuỗi" (MSG06, BR-18).
 */
export function useDeleteTask(onDeleted?: () => void) {
  const t = useTexts();
  const { removeTask } = usePendingDeletes();
  const [asking, setAsking] = useState<TaskDto | null>(null);

  const request = (task: TaskDto) => {
    if (task.seriesId) setAsking(task);
    else {
      removeTask(task, "this");
      onDeleted?.();
    }
  };
  const choose = (scope: "this" | "series") => {
    if (asking) removeTask(asking, scope);
    setAsking(null);
    onDeleted?.();
  };

  const dialog = (
    <ConfirmDialog open={asking !== null} onClose={() => setAsking(null)}>
      <h3 className="text-[17px] font-bold">{t.messages.MSG06.question}</h3>
      <p className="text-sm text-ink-muted">{asking?.title}</p>
      <Button variant="secondary" onClick={() => choose("this")}>
        {t.messages.MSG06.once}
      </Button>
      <Button className="!bg-danger !text-paper" onClick={() => choose("series")}>
        {t.messages.MSG06.series}
      </Button>
      <button type="button" className="h-10 text-sm font-semibold text-ink-muted" onClick={() => setAsking(null)}>
        {t.common.cancel}
      </button>
    </ConfirmDialog>
  );
  return { request, dialog };
}
