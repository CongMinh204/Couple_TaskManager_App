"use client";

import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icons";
import { Logo } from "@/components/ui/logo";
import { useSession } from "@/hooks/use-account";
import { utcOffsetLabel } from "@/lib/dates";
import { NAV_ITEMS } from "./nav-items";
import { PaletteSync } from "./palette-sync";
import { PartnerCacheGuard } from "./partner-cache-guard";
import { SidebarSlot } from "./sidebar-extra";

/**
 * Phone (< 880 px): bottom tab bar on the five tabs; the screens under them go back with their own
 * button. Computer: left sidebar everywhere.
 * Both devices are first-class (SRS 4.1.1).
 */
export function AppShell({ children }: { children: ReactNode }) {
  // Not the address: a form that is open over a tab has its own (`@modal`).
  const segments = useSelectedLayoutSegments();
  const me = useSession().data;
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const isActive = (href: string) => href === `/${segments[0]}`;
  const onTab = segments.length === 1 && NAV_ITEMS.some((item) => isActive(item.href));

  return (
    <div className="flex min-h-dvh w-full">
      <PaletteSync />
      <PartnerCacheGuard />
      <aside className="sticky top-0 hidden h-dvh w-[220px] flex-none flex-col gap-0.5 border-r border-hairline bg-sidebar px-2.5 py-4 min-[880px]:flex">
        <div className="flex items-center gap-2.5 px-2.5 pt-1 pb-4 text-[17px] font-bold">
          <Logo width={32} /> Cúp pồ
        </div>
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[14px] font-medium text-ink-muted transition-colors duration-200 hover:bg-track aria-[current=page]:bg-track aria-[current=page]:font-semibold aria-[current=page]:text-ink"
          >
            <Icon name={item.icon} size={18} />
            {item.label}
          </Link>
        ))}
        <div ref={setSlot} className="mt-5 px-1.5 empty:hidden" />
        <Link
          href="/settings"
          aria-label="Cài đặt"
          aria-current={isActive("/settings") ? "page" : undefined}
          className="mt-auto flex items-center gap-2.5 rounded-lg bg-track p-2.5 text-[13px] aria-[current=page]:font-semibold"
        >
          {me ? (
            <>
              <Avatar name={me.displayName} size={32} />
              <span className="min-w-0">
                <span className="block truncate">{me.displayName}</span>
                <span className="block truncate text-[11px] font-normal text-ink-muted">
                  {me.timeZone} · {utcOffsetLabel(me.timeZone)}
                </span>
              </span>
            </>
          ) : (
            <>
              <Icon name="gear" /> Cài đặt
            </>
          )}
        </Link>
      </aside>

      <div
        className={`flex min-w-0 flex-1 flex-col pb-(--tab-bar) min-[880px]:pb-0 ${onTab ? "" : "[--tab-bar:env(safe-area-inset-bottom,0px)]"}`}
      >
        <SidebarSlot value={slot}>{children}</SidebarSlot>
      </div>

      <nav
        aria-label="Thanh tab"
        hidden={!onTab}
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-hairline bg-surface px-1.5 pt-1.5 pb-[max(22px,env(safe-area-inset-bottom))] min-[880px]:hidden"
      >
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className="group flex flex-col items-center gap-[3px] py-1.5 text-[11px] font-medium text-ink-muted aria-[current=page]:font-semibold aria-[current=page]:text-ink"
          >
            <span className="grid h-[30px] w-[52px] place-items-center rounded-full transition-colors duration-200 group-aria-[current=page]:bg-highlight">
              <Icon name={item.icon} />
            </span>
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
