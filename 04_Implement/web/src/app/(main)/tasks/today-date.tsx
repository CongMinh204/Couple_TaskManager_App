"use client";

import { useSession } from "@/hooks/use-account";
import { formatLongDate } from "@/lib/dates";

/** "Thứ Bảy, 12 tháng 12" in the user's own time zone (BR-08). */
export function TodayDate() {
  const { data } = useSession();
  if (!data) return <span className="invisible">.</span>;
  return <span>{formatLongDate(new Date(), data.timeZone)}</span>;
}
