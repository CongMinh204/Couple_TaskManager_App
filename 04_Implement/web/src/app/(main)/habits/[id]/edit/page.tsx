import { EditHabitScreen } from "@/components/habits/habit-form";
import { HabitListScreen } from "@/components/habits/habit-list-screen";
import { PageTitle } from "@/components/ui/page-title";

/** The address opened directly. Links inside the app show the form over the current screen (`@modal`). */
export default async function EditHabitPage({ params }: PageProps<"/habits/[id]/edit">) {
  const { id } = await params;
  return (
    <>
      <PageTitle of="editHabit" />
      <HabitListScreen />
      <EditHabitScreen id={id} fallback={`/habits/${id}`} />
    </>
  );
}
