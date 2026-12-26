import { TaskDetailScreen } from "@/components/tasks/task-detail-screen";
import { PageTitle } from "@/components/ui/page-title";

export default async function TaskPage({ params }: PageProps<"/tasks/[id]">) {
  const { id } = await params;
  return (
    <>
      <PageTitle of="task" />
      <TaskDetailScreen id={id} />
    </>
  );
}
