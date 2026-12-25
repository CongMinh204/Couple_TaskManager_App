import type { ReactNode } from "react";
import { TitleSky } from "@/components/noel/night-sky";

/** Large title used by the tab screens (mockup: 30 px bold, date underneath). */
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="night-top relative flex items-center gap-2.5">
      <TitleSky className="-inset-x-[18px] -top-12" />
      <div className="flex-1">
        <h1 className="text-[30px] leading-[1.15] font-bold tracking-[-0.02em]">{title}</h1>
        {subtitle && <div className="text-[13px] text-ink-muted">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}
