import { NewHabitScreen } from "@/components/habits/habit-form";
import { PageTitle } from "@/components/ui/page-title";

/** "Thêm thói quen" over the screen it was opened from (mockup "Web · Thêm thói quen"). */
export default function NewHabitModal() {
  return (
    <>
      <PageTitle of="newHabit" />
      <NewHabitScreen />
    </>
  );
}
