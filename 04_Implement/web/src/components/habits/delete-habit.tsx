"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Toast } from "@/components/ui/toast";
import { useDeleteHabit } from "@/hooks/use-habits";
import { useTexts } from "@/i18n/use-texts";

/** UC-32: asks first (MSG13), and deletes the habit with this id. */
export function DeleteHabit({ id, onClose, onDeleted }: { id?: string; onClose: () => void; onDeleted?: () => void }) {
  const t = useTexts();
  const remove = useDeleteHabit();
  return (
    <>
      <ConfirmDialog
        open={!!id}
        onClose={onClose}
        place="mx-auto mt-[230px] mb-auto w-[calc(100%-36px)] max-w-[400px] min-[880px]:mt-[200px]"
        content="gap-3 px-[18px] pt-[22px] pb-4 text-center min-[880px]:px-5"
      >
        <h3 className="text-[17px] font-bold">{t.messages.MSG13.question}</h3>
        <p className="text-[14px] text-ink-muted">{t.messages.MSG13.warning}</p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose}>
            {t.common.no}
          </Button>
          <Button
            className="!bg-danger !text-on-danger"
            disabled={remove.isPending}
            onClick={() => id && remove.mutate(id, { onSuccess: onDeleted, onSettled: onClose })}
          >
            {t.habits.deleteForever}
          </Button>
        </div>
      </ConfirmDialog>
      {remove.isError && <Toast onDone={remove.reset}>{t.messages.MSG21}</Toast>}
    </>
  );
}
