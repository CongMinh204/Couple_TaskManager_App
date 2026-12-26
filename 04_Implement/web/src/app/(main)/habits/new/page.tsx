import { NewHabitScreen } from "@/components/habits/habit-form";
import { HabitListScreen } from "@/components/habits/habit-list-screen";
import { PageTitle } from "@/components/ui/page-title";

/** The address opened directly. Links inside the app show the form over the current screen (`@modal`). */
export default function NewHabitPage() {
  return (
    <>
      <PageTitle of="newHabit" />
      <HabitListScreen />
      <NewHabitScreen fallback="/habits" />
    </>
  );
}
