import { EditHabitScreen } from "@/components/habits/habit-form";
import { PageTitle } from "@/components/ui/page-title";

/** "Sửa thói quen" over the screen it was opened from. */
export default async function EditHabitModal({ params }: PageProps<"/habits/[id]/edit">) {
  return (
    <>
      <PageTitle of="editHabit" />
      <EditHabitScreen id={(await params).id} />
    </>
  );
}
