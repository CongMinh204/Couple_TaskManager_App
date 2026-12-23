import type { Metadata } from "next";
import { NewHabitScreen } from "@/components/habits/habit-form";
import { HabitListScreen } from "@/components/habits/habit-list-screen";

export const metadata: Metadata = { title: "Thêm thói quen · Cúp pồ" };

/** The address opened directly. Links inside the app show the form over the current screen (`@modal`). */
export default function NewHabitPage() {
  return (
    <>
      <HabitListScreen />
      <NewHabitScreen fallback="/habits" />
    </>
  );
}
