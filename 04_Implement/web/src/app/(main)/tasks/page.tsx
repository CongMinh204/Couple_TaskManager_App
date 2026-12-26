import { TaskListScreen } from "@/components/tasks/task-list-screen";
import { PageTitle } from "@/components/ui/page-title";

export default function TasksPage() {
  return (
    <>
      <PageTitle of="tasks" />
      <TaskListScreen />
    </>
  );
}
