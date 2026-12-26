import { NewTaskScreen } from "@/components/tasks/task-form-screens";
import { TaskListScreen } from "@/components/tasks/task-list-screen";
import { PageTitle } from "@/components/ui/page-title";
import { dateParam } from "@/lib/dates";

/** The address opened directly. Links inside the app show the form over the current screen (`@modal`). */
export default async function NewTaskPage({ searchParams }: PageProps<"/tasks/new">) {
  return (
    <>
      <PageTitle of="newTask" />
      <TaskListScreen />
      <NewTaskScreen date={dateParam((await searchParams).date)} fallback="/tasks" />
    </>
  );
}
