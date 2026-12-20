import type { IconName } from "@/components/ui/icons";

/** The five tabs, in the order of SRS 4.1.1. */
export const NAV_ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/tasks", label: "Hôm nay", icon: "today" },
  { href: "/calendar", label: "Lịch", icon: "calendar" },
  { href: "/timer", label: "Hẹn giờ", icon: "timer" },
  { href: "/stats", label: "Thống kê", icon: "stats" },
  { href: "/habits", label: "Thói quen", icon: "habits" },
];
