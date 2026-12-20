import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icons";

/** Large title used by the tab screens (mockup: 30 px bold, date underneath). */
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex-1">
        <h1 className="text-[30px] leading-[1.15] font-bold tracking-[-0.02em]">{title}</h1>
        {subtitle && <div className="text-[13px] text-ink-muted">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

export function SettingsLink() {
  return (
    <Link href="/settings" aria-label="Cài đặt" className="grid size-10 place-items-center rounded-lg hover:bg-track min-[880px]:hidden">
      <Icon name="gear" />
    </Link>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex w-full max-w-[720px] flex-col gap-3.5 px-[18px] pt-12 pb-8">{children}</main>;
}

export function ComingSoon({ milestone }: { milestone: string }) {
  return (
    <p className="rounded-[10px] border border-dashed border-hairline p-4 text-sm text-ink-muted">
      Màn hình này sẽ có ở {milestone}.
    </p>
  );
}
