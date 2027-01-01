import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";

/** What a list shows while it has nothing in it (board "Lịch, ngày trống"). */
export function EmptyState({ icon, className = "", children }: { icon: IconName; className?: string; children: ReactNode }) {
  return (
    <div className={`flex flex-col items-center gap-3 px-4 py-8 text-center text-ink-muted ${className}`}>
      <span className="grid size-12 place-items-center rounded-xl bg-sidebar">
        <Icon name={icon} size={24} />
      </span>
      {children}
    </div>
  );
}
