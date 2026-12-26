import { Suspense } from "react";
import { FocusHistoryScreen } from "@/components/timer/focus-history";
import { PageTitle } from "@/components/ui/page-title";

export default function Page() {
  return (
    <>
      <PageTitle of="focusHistory" />
      {/* The screen reads the day, week or month from the address. */}
      <Suspense>
        <FocusHistoryScreen />
      </Suspense>
    </>
  );
}
