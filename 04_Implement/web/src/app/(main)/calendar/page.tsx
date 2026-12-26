import { Suspense } from "react";
import { CalendarLoading, CalendarScreen } from "@/components/calendar/calendar-screen";
import { PageTitle } from "@/components/ui/page-title";

export default function Page() {
  return (
    <>
      <PageTitle of="calendar" />
      {/* The screen reads its view and day from the address. */}
      <Suspense fallback={<CalendarLoading />}>
        <CalendarScreen />
      </Suspense>
    </>
  );
}
