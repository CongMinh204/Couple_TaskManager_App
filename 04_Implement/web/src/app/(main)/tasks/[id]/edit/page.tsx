import type { Metadata } from "next";
import { EditTaskScreen } from "@/components/tasks/task-form-screens";
import { TaskListScreen } from "@/components/tasks/task-list-screen";

export const metadata: Metadata = { title: "Sửa việc · Cúp pồ" };

/** The address opened directly. Links inside the app show the form over the current screen (`@modal`). */
export default async function EditTaskPage({ params }: PageProps<"/tasks/[id]/edit">) {
  const { id } = await params;
  return (
    <>
      <TaskListScreen />
      <EditTaskScreen id={id} fallback={`/tasks/${id}`} />
    </>
  );
}
