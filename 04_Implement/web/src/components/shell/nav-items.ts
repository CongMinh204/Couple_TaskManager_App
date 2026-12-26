import type { IconName } from "@/components/ui/icons";
import type { Texts } from "@/i18n/vi";

/** The five tabs, in the order of SRS 4.1.1. `name`: under which the texts have what they are called. */
export const NAV_ITEMS: { href: string; name: keyof Texts["nav"]; icon: IconName }[] = [
  { href: "/tasks", name: "tasks", icon: "today" },
  { href: "/calendar", name: "calendar", icon: "calendar" },
  { href: "/timer", name: "timer", icon: "timer" },
  { href: "/stats", name: "stats", icon: "stats" },
  { href: "/habits", name: "habits", icon: "habits" },
];
