import type { Metadata } from "next";
import { ComingSoon, PageHeader, Screen } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Lịch · Cúp pồ" };

export default function Page() {
  return (
    <Screen>
      <PageHeader title="Lịch" />
      <ComingSoon milestone="M5 (Lịch)" />
    </Screen>
  );
}
