import type { Metadata } from "next";
import { Suspense } from "react";
import { FocusHistoryScreen } from "@/components/timer/focus-history";

export const metadata: Metadata = { title: "Lịch sử tập trung · Cúp pồ" };

export default function Page() {
  return (
    // The screen reads the day, week or month from the address.
    <Suspense>
      <FocusHistoryScreen />
    </Suspense>
  );
}
