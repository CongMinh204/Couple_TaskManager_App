"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { NAV_ITEMS } from "./nav-items";
import { PaletteSync } from "./palette-sync";
import { PartnerCacheGuard } from "./partner-cache-guard";

/**
 * Phone (< 880 px): bottom tab bar. Computer: left sidebar.
 * Both devices are first-class (SRS 4.1.1).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-dvh w-full">
      <PaletteSync />
      <PartnerCacheGuard />
      <aside className="sticky top-0 hidden h-dvh w-60 flex-none flex-col gap-1 border-r border-hairline bg-surface px-3 pt-8 min-[880px]:flex">
        <div className="px-3 pb-5 text-[22px] font-bold tracking-tight">Cúp pồ</div>
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-muted transition-colors duration-200 hover:bg-track aria-[current=page]:bg-track aria-[current=page]:font-semibold aria-[current=page]:text-ink"
          >
            <Icon name={item.icon} />
            {item.label}
          </Link>
        ))}
        <Link
          href="/settings"
          aria-current={isActive("/settings") ? "page" : undefined}
          className="mt-auto mb-6 flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-muted hover:bg-track aria-[current=page]:bg-track aria-[current=page]:text-ink"
        >
          <Icon name="gear" />
          Cài đặt
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-[calc(76px+env(safe-area-inset-bottom))] min-[880px]:pb-0">{children}</div>

      <nav
        aria-label="Thanh tab"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-hairline bg-surface px-1.5 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] min-[880px]:hidden"
      >
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className="group flex flex-col items-center gap-[3px] py-1.5 text-[11px] font-medium text-ink-muted aria-[current=page]:font-semibold aria-[current=page]:text-ink"
          >
            <span className="grid h-[30px] w-[52px] place-items-center rounded-full transition-colors duration-200 group-aria-[current=page]:bg-[color-mix(in_srgb,var(--accent-2)_35%,var(--paper))]">
              <Icon name={item.icon} />
            </span>
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
