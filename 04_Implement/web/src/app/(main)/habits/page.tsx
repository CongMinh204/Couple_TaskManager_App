import type { Metadata } from "next";
import { ComingSoon, PageHeader, Screen } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Thói quen · Cúp pồ" };

export default function Page() {
  return (
    <Screen>
      <PageHeader title="Thói quen" />
      <ComingSoon milestone="giai đoạn 3" />
    </Screen>
  );
}
