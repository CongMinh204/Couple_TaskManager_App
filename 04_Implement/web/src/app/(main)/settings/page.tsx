import type { Metadata } from "next";
import { SettingsScreen } from "@/components/settings/settings-screen";

export const metadata: Metadata = { title: "Cài đặt · Cúp pồ" };

/** SC-13 Settings (UC-35, UC-02). */
export default function SettingsPage() {
  return <SettingsScreen />;
}
