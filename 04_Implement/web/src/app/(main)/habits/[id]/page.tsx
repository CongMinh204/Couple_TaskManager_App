import { HabitDetailScreen } from "@/components/habits/habit-detail-screen";
import { PageTitle } from "@/components/ui/page-title";

export default async function HabitPage({ params }: PageProps<"/habits/[id]">) {
  return (
    <>
      <PageTitle of="habit" />
      <HabitDetailScreen id={(await params).id} />
    </>
  );
}
