"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useTexts } from "@/i18n/use-texts";
import { Icon } from "./icons";
import { arrive } from "@/lib/motion";
import { EdgeStrip } from "./top-edge";

/** Modal confirm dialog (native <dialog>: focus trap and Esc to close). */
export function ConfirmDialog({
  open,
  onClose,
  place = "m-auto w-[calc(100%-36px)] max-w-[400px]",
  content = "gap-3 px-[18px] pt-[22px] pb-4 text-center",
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Position and width on the screen. */
  place?: string;
  /** Spacing and alignment of what is inside. */
  content?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      arrive(dialog, "grow");
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`${place} rounded-2xl bg-paper p-0 text-ink shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--shade)_55%,transparent)] backdrop:bg-[color-mix(in_srgb,var(--shade)_38%,transparent)]`}
    >
      <EdgeStrip over="window" />
      <div role="alertdialog" className={`flex flex-col ${content}`}>
        {children}
      </div>
    </dialog>
  );
}

/** Dialogs that hold the page still; one can open over another. */
let locks = 0;

/** Stops the page behind from scrolling, and keeps it in place when its scrollbar goes away. */
export function useScrollLock() {
  useEffect(() => {
    const root = document.documentElement;
    if (++locks === 1) {
      document.body.style.paddingRight = `${window.innerWidth - root.clientWidth}px`;
      root.style.overflow = "hidden";
    }
    return () => {
      if (--locks > 0) return;
      root.style.overflow = "";
      document.body.style.paddingRight = "";
    };
  }, []);
}

/**
 * A form in front of the current screen (mockup "Thêm việc"): the whole screen on phones, a card on
 * computers. × and Esc call `onClose`; ✓ and Enter call `onSave`.
 */
export function FormDialog({
  title,
  place = "min-[880px]:mt-[70px] min-[880px]:mb-8",
  width = "min-[880px]:w-[560px]",
  saving = false,
  onClose,
  onSave,
  children,
}: {
  title: string;
  /** Space over and under the card. */
  place?: string;
  width?: string;
  saving?: boolean;
  onClose: () => void;
  onSave?: () => void;
  children: ReactNode;
}) {
  const t = useTexts();
  const ref = useRef<HTMLDialogElement>(null);
  useScrollLock();
  // A layout effect, so that the fields can take the focus in their own effects.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      // A confirm dialog inside the form also reports its closing here.
      onClose={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-paper p-0 text-ink backdrop:bg-[color-mix(in_srgb,var(--shade)_38%,transparent)] min-[880px]:bg-transparent"
    >
      <EdgeStrip over="form" />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!saving) onSave?.();
        }}
        className={`${place} ${width} flex flex-col pt-(--clock) pb-[calc(24px+env(safe-area-inset-bottom))] min-[880px]:mx-auto min-[880px]:max-w-[calc(100%-32px)] min-[880px]:gap-3.5 min-[880px]:rounded-2xl min-[880px]:bg-paper min-[880px]:px-[26px] min-[880px]:pt-2.5 min-[880px]:pb-[26px] min-[880px]:shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--shade)_55%,transparent)]`}
      >
        <div className="flex items-center px-2.5 pb-1.5 min-[880px]:-mx-3.5 min-[880px]:p-0">
          <button type="button" aria-label={t.common.close} onClick={() => ref.current?.close()} className="grid size-10 place-items-center">
            <Icon name="close" />
          </button>
          <h2 className="flex-1 text-center text-[17px] font-bold">{title}</h2>
          <button type="submit" aria-label={t.common.save} disabled={!onSave || saving} className="grid size-10 place-items-center disabled:opacity-50">
            <Icon name="check" />
          </button>
        </div>
        <div className="flex flex-col gap-3.5 px-[18px] pt-1 min-[880px]:p-0">{children}</div>
      </form>
    </dialog>
  );
}
