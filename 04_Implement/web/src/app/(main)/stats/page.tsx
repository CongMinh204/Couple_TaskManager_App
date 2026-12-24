import type { Metadata } from "next";
import { StatsScreen } from "@/components/stats/stats-screen";

export const metadata: Metadata = { title: "Thống kê · Cúp pồ" };

export default function Page() {
  return <StatsScreen />;
}
