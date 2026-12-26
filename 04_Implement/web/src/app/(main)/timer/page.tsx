import { Suspense } from "react";
import { TimerLoading, TimerScreen } from "@/components/timer/timer-screen";
import { PageTitle } from "@/components/ui/page-title";

export default function Page() {
  return (
    <>
      <PageTitle of="timer" />
      {/* The screen reads the task to work on from the address. */}
      <Suspense fallback={<TimerLoading />}>
        <TimerScreen />
      </Suspense>
    </>
  );
}
