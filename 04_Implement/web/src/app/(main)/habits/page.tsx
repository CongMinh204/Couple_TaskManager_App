import type { Metadata } from "next";
import { HabitListScreen } from "@/components/habits/habit-list-screen";

export const metadata: Metadata = { title: "Thói quen · Cúp pồ" };

export default function Page() {
  return <HabitListScreen />;
}
