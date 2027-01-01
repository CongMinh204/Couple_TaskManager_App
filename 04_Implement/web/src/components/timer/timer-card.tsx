import type { ReactNode } from "react";

/** The timer, and on computers its list beside it. */
export const columns =
  "flex flex-col gap-4 min-[880px]:flex-row min-[880px]:flex-wrap min-[880px]:items-start min-[880px]:gap-6 wide:flex-1 wide:flex-nowrap wide:items-stretch wide:gap-4";

/**
 * The countdown or the stopwatch itself. On wide windows it is a card beside the list: the switch between the two
 * stays at its top, and the rest is in the middle.
 */
export function TimerCard({
  label,
  modePill,
  className = "",
  children,
}: {
  label: string;
  modePill: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={`flex min-w-0 flex-col gap-4 wide:flex-[3_1_0] wide:rounded-xl wide:border wide:border-hairline wide:bg-surface wide:p-6 ${className}`}
    >
      {modePill}
      <div className="contents *:rise wide:flex wide:flex-1 wide:flex-col wide:items-center wide:justify-center wide:gap-4">{children}</div>
    </section>
  );
}
