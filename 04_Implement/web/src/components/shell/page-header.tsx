import type { ReactNode } from "react";
import { TitleSky } from "@/components/noel/night-sky";

/** Large title used by the tab screens (mockup: 30 px, the date underneath). */
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="night-top relative flex items-center gap-3">
      <TitleSky className="-inset-x-4" />
      <div className="flex-1">
        <h1 className="text-2xl font-medium">{title}</h1>
        {subtitle && <div className="text-sm text-ink-muted">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}
