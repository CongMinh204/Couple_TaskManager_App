import type { Metadata } from "next";
import { CalendarScreen } from "@/components/calendar/calendar-screen";

export const metadata: Metadata = { title: "Lịch · Cúp pồ" };

export default function Page() {
  return <CalendarScreen />;
}
