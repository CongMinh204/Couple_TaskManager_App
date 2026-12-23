import type { Metadata } from "next";
import { Suspense } from "react";
import { TimerLoading, TimerScreen } from "@/components/timer/timer-screen";

export const metadata: Metadata = { title: "Hẹn giờ · Cúp pồ" };

export default function Page() {
  return (
    // The screen reads the task to work on from the address.
    <Suspense fallback={<TimerLoading />}>
      <TimerScreen />
    </Suspense>
  );
}
