import type { Metadata } from "next";
import { EditHabitScreen } from "@/components/habits/habit-form";
import { HabitListScreen } from "@/components/habits/habit-list-screen";

export const metadata: Metadata = { title: "Sửa thói quen · Cúp pồ" };

/** The address opened directly. Links inside the app show the form over the current screen (`@modal`). */
export default async function EditHabitPage({ params }: PageProps<"/habits/[id]/edit">) {
  const { id } = await params;
  return (
    <>
      <HabitListScreen />
      <EditHabitScreen id={id} fallback={`/habits/${id}`} />
    </>
  );
}
