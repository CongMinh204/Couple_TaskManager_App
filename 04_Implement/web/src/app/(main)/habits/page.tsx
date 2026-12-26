import { HabitListScreen } from "@/components/habits/habit-list-screen";
import { PageTitle } from "@/components/ui/page-title";

export default function Page() {
  return (
    <>
      <PageTitle of="habits" />
      <HabitListScreen />
    </>
  );
}
