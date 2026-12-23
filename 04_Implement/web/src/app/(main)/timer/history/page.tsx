import type { Metadata } from "next";
import { FocusHistoryScreen } from "@/components/timer/focus-history";

export const metadata: Metadata = { title: "Lịch sử tập trung · Cúp pồ" };

export default function Page() {
  return <FocusHistoryScreen />;
}
