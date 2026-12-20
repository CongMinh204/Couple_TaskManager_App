"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Modal confirm dialog (native <dialog>: focus trap and Esc to close). */
export function ConfirmDialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[calc(100%-36px)] max-w-[400px] rounded-2xl bg-paper p-0 text-ink shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--ink)_55%,transparent)] backdrop:bg-[color-mix(in_srgb,var(--ink)_38%,transparent)]"
    >
      <div role="alertdialog" className="flex flex-col gap-3 px-[18px] pt-[22px] pb-4 text-center">
        {children}
      </div>
    </dialog>
  );
}
