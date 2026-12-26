import { EditTaskScreen } from "@/components/tasks/task-form-screens";
import { TaskListScreen } from "@/components/tasks/task-list-screen";
import { PageTitle } from "@/components/ui/page-title";

/** The address opened directly. Links inside the app show the form over the current screen (`@modal`). */
export default async function EditTaskPage({ params }: PageProps<"/tasks/[id]/edit">) {
  const { id } = await params;
  return (
    <>
      <PageTitle of="editTask" />
      <TaskListScreen />
      <EditTaskScreen id={id} fallback={`/tasks/${id}`} />
    </>
  );
}
