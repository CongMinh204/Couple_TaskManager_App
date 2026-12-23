import type { Metadata } from "next";
import { EditHabitScreen } from "@/components/habits/habit-form";

export const metadata: Metadata = { title: "Sửa thói quen · Cúp pồ" };

/** "Sửa thói quen" over the screen it was opened from. */
export default async function EditHabitModal({ params }: PageProps<"/habits/[id]/edit">) {
  return <EditHabitScreen id={(await params).id} />;
}
