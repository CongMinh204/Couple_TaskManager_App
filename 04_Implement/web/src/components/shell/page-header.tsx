import type { ReactNode } from "react";
import { TitleNight } from "./title-night";

/** Large title used by the tab screens (mockup: 30 px, the date underneath). */
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="night-top relative flex items-center gap-3">
      <TitleNight className="-inset-x-4" />
      <div className="flex-1">
        <h1 className="text-2xl font-medium">{title}</h1>
        {subtitle && <div className="text-sm text-ink-muted">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}
