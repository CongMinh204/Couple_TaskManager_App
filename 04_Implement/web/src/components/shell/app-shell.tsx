"use client";

import Link from "next/link";
import { usePathname, useSelectedLayoutSegments } from "next/navigation";
import { useState, type ReactNode } from "react";
import { HanoiPage, HanoiSidebar } from "@/components/new-year/hanoi";
import { PageSky, SidebarSky } from "@/components/noel/night-sky";
import { ProblemPage } from "@/components/problem/problem-page";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icons";
import { Logo } from "@/components/ui/logo";
import { REST_OF_NAME, SHORT_NAME } from "@/constants/app";
import { useServerTrouble, useSession } from "@/hooks/use-account";
import { useSnowfall } from "@/hooks/use-palette";
import { useTexts } from "@/i18n/use-texts";
import { utcOffsetLabel } from "@/lib/dates";
import { AccountMenu } from "./account-menu";
import { DeviceSync } from "./device-sync";
import { NAV_ITEMS } from "./nav-items";
import { OfflineGuard, OfflineLine } from "./offline";
import { PartnerCacheGuard } from "./partner-cache-guard";
import { SettingsSync } from "./settings-sync";
import { SidebarSlot } from "./sidebar-extra";

/**
 * Phone (< 880 px): bottom tab bar on the five tabs; the screens under them go back with their own
 * button. Computer: left sidebar everywhere.
 * Both devices are first-class (SRS 4.1.1).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTexts();
  // Not the address: a form that is open over a tab has its own (`@modal`).
  const segments = useSelectedLayoutSegments();
  const me = useSession().data;
  const { isDown, isAsking, askAgain } = useServerTrouble();
  const snowfall = useSnowfall();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const isActive = (href: string) => href === `/${segments[0]}`;
  const onTab = segments.length === 1 && NAV_ITEMS.some((item) => isActive(item.href));
  // On phones that form covers the title.
  const isCovered = !isActive(usePathname());

  if (isDown) return <ProblemPage problem="data" again={askAgain} waiting={isAsking} />;
  return (
    <>
      <OfflineLine />
      <div className="flex min-h-(--screen) w-full">
        <SettingsSync />
        <DeviceSync />
        <PartnerCacheGuard />
        {/* On phones the days over the calendar are in the colour of the page: the night ends above them. */}
        <PageSky on={snowfall} title={onTab && !isCovered} className={`min-[880px]:left-60 ${isActive("/calendar") ? "[--dusk:186px]" : ""}`} />
        <HanoiPage tab={NAV_ITEMS.findIndex((item) => isActive(item.href))} className="min-[880px]:left-60" />
        {/* Over the screen beside it, for the menu that is wider than this. */}
        <aside className="night sticky top-(--banner) z-20 hidden h-(--screen) w-60 flex-none flex-col gap-0.5 border-r border-hairline bg-sidebar px-3 py-4 noel:border-0 newyear:border-0 min-[880px]:flex [--words:276px] has-[[data-weeks='5']]:[--words:498px] has-[[data-weeks='6']]:[--words:526px]">
          <SidebarSky month={isActive("/calendar") || isActive("/tasks")} />
          <HanoiSidebar />
          <div className="flex items-center gap-3 px-3 pb-6 text-lg font-semibold">
            <Logo width={32} />
            {/* In one line it has no room. */}
            <span>
              {SHORT_NAME} <span className="block text-sm font-normal">{REST_OF_NAME}</span>
            </span>
          </div>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className="flex h-9 flex-none items-center gap-3 rounded-lg px-3 font-medium text-ink-muted transition-colors duration-150 ease-(--ease) hover:bg-track aria-[current=page]:bg-track aria-[current=page]:text-ink"
            >
              <Icon name={item.icon} />
              {t.nav[item.name]}
            </Link>
          ))}
          <div ref={setSlot} className="mt-6 px-1 empty:hidden" />
          {me && (
            <AccountMenu sidebar className="day mt-auto flex items-center gap-2 rounded-lg bg-track py-2 pr-1 pl-2 text-left text-sm">
              <Avatar name={me.displayName} src={me.avatarUrl} size={32} />
              <span className="min-w-0">
                <span className="block truncate">{me.displayName}</span>
                <span className="block truncate text-xs text-ink-muted">
                  {me.timeZone} · {utcOffsetLabel(me.timeZone)}
                </span>
              </span>
            </AccountMenu>
          )}
        </aside>

        {/* Clipped at the sides: what slides in from there must not widen the page, which would move the tab bar. */}
        <div
          className={`flex min-w-0 flex-1 flex-col overflow-x-clip pb-(--tab-bar) min-[880px]:pb-0 ${onTab ? "" : "[--tab-bar:env(safe-area-inset-bottom,0px)]"}`}
        >
          <SidebarSlot value={slot}>{children}</SidebarSlot>
          <OfflineGuard />
        </div>

        <nav
          aria-label={t.nav.tabs}
          hidden={!onTab}
          className="fixed inset-x-0 bottom-0 z-10 grid h-(--tab-bar) grid-cols-5 border-t border-hairline bg-surface px-2 pt-2 min-[880px]:hidden"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className="group flex h-13 flex-col items-center gap-1 text-xs font-medium text-ink-muted aria-[current=page]:text-ink"
            >
              <span className="grid h-8 w-12 place-items-center rounded-lg transition-colors duration-150 ease-(--ease) group-aria-[current=page]:bg-highlight">
                <Icon name={item.icon} />
              </span>
              {t.nav[item.name]}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
