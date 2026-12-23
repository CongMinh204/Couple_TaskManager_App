import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";

/** A line about the whole screen (boards "Của Linh" and "Đã lưu trữ"). */
export function Note({ icon, className = "", children }: { icon: IconName; className?: string; children: ReactNode }) {
  return (
    <p className={`flex items-center gap-2 rounded-lg border border-dashed border-outline px-3 py-2 text-[13px] text-ink-muted ${className}`}>
      <Icon name={icon} size={16} />
      <span className="min-w-0 wrap-break-word">{children}</span>
    </p>
  );
}
