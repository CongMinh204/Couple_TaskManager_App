import type { Metadata } from "next";
import { HabitDetailScreen } from "@/components/habits/habit-detail-screen";

export const metadata: Metadata = { title: "Chi tiết thói quen · Cúp pồ" };

export default async function HabitPage({ params }: PageProps<"/habits/[id]">) {
  return <HabitDetailScreen id={(await params).id} />;
}
