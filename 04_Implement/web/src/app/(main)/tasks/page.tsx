import type { Metadata } from "next";
import { ComingSoon, PageHeader, Screen, SettingsLink } from "@/components/shell/page-header";
import { PairingHint } from "./pairing-hint";
import { TodayDate } from "./today-date";

export const metadata: Metadata = { title: "Hôm nay · Cúp pồ" };

export default function TasksPage() {
  return (
    <Screen>
      <PageHeader title="Hôm nay" subtitle={<TodayDate />} action={<SettingsLink />} />
      <PairingHint />
      <ComingSoon milestone="M3 (Việc)" />
    </Screen>
  );
}
