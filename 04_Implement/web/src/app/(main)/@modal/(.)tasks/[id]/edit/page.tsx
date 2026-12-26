import { EditTaskScreen } from "@/components/tasks/task-form-screens";
import { PageTitle } from "@/components/ui/page-title";

/** "Sửa việc" over the screen it was opened from. */
export default async function EditTaskModal({ params }: PageProps<"/tasks/[id]/edit">) {
  return (
    <>
      <PageTitle of="editTask" />
      <EditTaskScreen id={(await params).id} />
    </>
  );
}
