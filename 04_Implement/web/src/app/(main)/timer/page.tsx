import type { Metadata } from "next";
import { ComingSoon, PageHeader, Screen } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Hẹn giờ · Cúp pồ" };

export default function Page() {
  return (
    <Screen>
      <PageHeader title="Hẹn giờ" />
      <ComingSoon milestone="giai đoạn 2" />
    </Screen>
  );
}
