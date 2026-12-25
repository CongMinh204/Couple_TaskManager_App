"use client";

import { useRouter } from "next/navigation";
import { MiniMonth } from "@/components/calendar/mini-month";
import { SidebarExtra } from "@/components/shell/sidebar-extra";
import { useSession, useSettings } from "@/hooks/use-account";
import { useClock } from "@/hooks/use-clock";
import { useMediaQuery } from "@/hooks/use-media-query";
import { localDate } from "@/lib/task-groups";

/** The small month in the sidebar on "Hôm nay": a day opens the calendar there (mockup "Web · Hôm nay"). */
export function TodayMonth() {
  const router = useRouter();
  const me = useSession().data;
  const weekStart = useSettings().data?.settings.weekStart ?? 1;
  const now = useClock();
  const sidebar = useMediaQuery("(min-width: 880px)");
  if (!me || !sidebar) return null;
  const today = localDate(new Date(now), me.timeZone);
  return (
    <SidebarExtra>
      <MiniMonth days={[today]} today={today} weekStart={weekStart} onPick={(date) => router.push(`/calendar?view=month&date=${date}`)} />
    </SidebarExtra>
  );
}
