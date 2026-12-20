import type { Metadata } from "next";
import { LabelsScreen } from "@/components/settings/labels-screen";

export const metadata: Metadata = { title: "Quản lý nhãn · Cúp pồ" };

export default function LabelsPage() {
  return <LabelsScreen />;
}
