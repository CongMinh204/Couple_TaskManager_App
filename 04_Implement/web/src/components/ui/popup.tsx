"use client";

import { useId, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { useLeaving } from "@/hooks/use-leaving";
import { useTexts } from "@/i18n/use-texts";
import { arrive, closeAway, isStill, shut } from "@/lib/motion";
import { Button } from "./button";
import { useScrollLock } from "./dialog";
import { Icon } from "./icons";
import { EdgeStrip } from "./top-edge";

/** At the bottom on phones, in the middle on computers, where it needs a width. */
const PLACE =
  "inset-x-0 top-auto bottom-0 max-h-[calc(100dvh-44px)] w-full rounded-t-[20px] min-[880px]:inset-0 min-[880px]:m-auto min-[880px]:max-h-[calc(100dvh-64px)] min-[880px]:rounded-2xl";
export const POPUP_PLACE = `${PLACE} min-[880px]:w-[460px]`;
/** The same for a list. */
export const LIST_PLACE = `${PLACE} min-[880px]:w-[480px]`;

/** Opens a window: a sheet on phones; on computers out of the control that was pressed, or as the window it is. */
function openModal(dialog: HTMLDialogElement) {
  dialog.showModal();
  const wide = matchMedia("(min-width: 880px)").matches;
  arrive(dialog, !wide ? "sheet" : dialog.dataset.big !== undefined ? "window" : "grow");
}

/**
 * A window over the screen, or over another one. Esc and a press beside it close it, and so does Back on Android
 * (`onBack` can do something else then). A field with `data-focus` gets the focus.
 */
export function Floating({
  labelledBy,
  className,
  onBack,
  onClose,
  big = false,
  children,
}: {
  labelledBy: string;
  /** Place, size and shape. */
  className: string;
  /** A large window, which does not grow out of a button. */
  big?: boolean;
  /** Returns true when the window stays. */
  onBack?: () => boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedBeside = useRef(false);
  useScrollLock();
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    // The last one opened is in front. When both come at once, this effect runs before the one of the window around it.
    const around = dialog.parentElement?.closest("dialog");
    if (around && !around.open) openModal(around);
    openModal(dialog);
    // React's `autoFocus` comes before this, when nothing in here can take the focus yet.
    (dialog.querySelector<HTMLElement>("[data-focus]") ?? dialog).focus();
  }, []);
  // Also when the address closes it: Back, or a button that saves.
  useLeaving(ref, closeAway);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={labelledBy}
      data-big={big ? "" : undefined}
      // A window opened from this one also reports its closing and its presses here.
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        if (onBack?.()) return e.preventDefault();
        // Esc: it leaves the way it came. A second one in a row may not be held back, and closes it at once.
        if (e.cancelable && !isStill()) {
          e.preventDefault();
          shut(e.currentTarget);
        }
      }}
      onClose={(e) => e.target === e.currentTarget && onClose()}
      onPointerDown={(e: PointerEvent) => (pressedBeside.current = e.target === e.currentTarget)}
      onClick={(e) => e.target === e.currentTarget && pressedBeside.current && shut(e.currentTarget)}
      className={`fixed m-0 max-w-none overscroll-contain bg-paper p-0 text-ink shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--shade)_55%,transparent)] outline-none backdrop:bg-[color-mix(in_srgb,var(--shade)_38%,transparent)] ${className}`}
    >
      <EdgeStrip over="window" />
      {children}
    </dialog>
  );
}

/** Closes the window around the button. */
export function CloseButton({ label, className = "" }: { label?: string; className?: string }) {
  const t = useTexts();
  return (
    <button
      type="button"
      aria-label={label ?? t.common.close}
      onClick={(e) => shut(e.currentTarget.closest("dialog"))}
      className={`grid size-10 flex-none place-items-center rounded-lg hover:bg-track ${className}`}
    >
      <Icon name="close" />
    </button>
  );
}

/** A small window for one change (boards "Popup"). Enter in a field calls `onSave`. */
export function Popup({
  title,
  description,
  tall = false,
  footer,
  onSave,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  /** A long list, which scrolls between the title and the buttons. */
  tall?: boolean;
  footer: ReactNode;
  onSave?: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <Floating
      labelledBy={id}
      onClose={onClose}
      className={`${POPUP_PLACE} ${tall ? "h-[700px] overflow-hidden min-[880px]:h-[620px]" : "overflow-y-auto"}`}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSave?.();
        }}
        className={`flex flex-col gap-3.5 px-5 pt-5 pb-[max(28px,env(safe-area-inset-bottom))] min-[880px]:pb-5 ${tall ? "h-full" : ""}`}
      >
        <div className="flex items-start gap-2.5">
          <div className="min-w-0 flex-1">
            <h3 id={id} className="text-[18px] font-bold wrap-break-word">
              {title}
            </h3>
            {description && <p className="mt-[3px] text-[13px] leading-[1.45] text-ink-muted">{description}</p>}
          </div>
          <CloseButton className="-mt-2 -mr-2.5" />
        </div>
        {tall ? (
          // The scrollbar goes into the space at the right, not into the list.
          <div className="-mr-5 min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="w-[calc(100vw-40px)] min-[880px]:w-[420px]">{children}</div>
          </div>
        ) : (
          children && <div>{children}</div>
        )}
        <div className={`flex flex-wrap items-center justify-end gap-2.5 ${tall ? "border-t border-hairline pt-3.5" : ""}`}>{footer}</div>
      </form>
    </Floating>
  );
}

/** Closes the popup around it without a change. */
export function CancelButton({ children }: { children?: ReactNode }) {
  const t = useTexts();
  return (
    <Button variant="secondary" size="popup" onClick={(e) => shut(e.currentTarget.closest("dialog"))}>
      {children ?? t.common.cancel}
    </Button>
  );
}
