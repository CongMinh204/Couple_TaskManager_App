import type { ReactNode } from "react";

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
      className={`flex min-w-0 flex-col gap-3.5 wide:flex-[3_1_0] wide:gap-4 wide:rounded-[10px] wide:border wide:border-hairline wide:bg-surface wide:p-6 ${className}`}
    >
      {modePill}
      <div className="contents *:rise wide:flex wide:flex-1 wide:flex-col wide:items-center wide:justify-center wide:gap-4">{children}</div>
    </section>
  );
}
