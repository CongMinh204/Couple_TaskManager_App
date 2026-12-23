import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarLoading, CalendarScreen } from "@/components/calendar/calendar-screen";

export const metadata: Metadata = { title: "Lịch · Cúp pồ" };

export default function Page() {
  return (
    // The screen reads its view and day from the address.
    <Suspense fallback={<CalendarLoading />}>
      <CalendarScreen />
    </Suspense>
  );
}
