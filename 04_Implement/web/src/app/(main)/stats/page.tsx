import type { Metadata } from "next";
import { ComingSoon, PageHeader, Screen } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Thống kê · Cúp pồ" };

export default function Page() {
  return (
    <Screen>
      <PageHeader title="Thống kê" />
      <ComingSoon milestone="giai đoạn 4" />
    </Screen>
  );
}
