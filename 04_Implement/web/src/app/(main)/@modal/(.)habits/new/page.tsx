import type { Metadata } from "next";
import { NewHabitScreen } from "@/components/habits/habit-form";

export const metadata: Metadata = { title: "Thêm thói quen · Cúp pồ" };

/** "Thêm thói quen" over the screen it was opened from (mockup "Web · Thêm thói quen"). */
export default function NewHabitModal() {
  return <NewHabitScreen />;
}
