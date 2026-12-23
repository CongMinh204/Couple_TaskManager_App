import type { Metadata } from "next";
import { EditTaskScreen } from "@/components/tasks/task-form-screens";

export const metadata: Metadata = { title: "Sửa việc · Cúp pồ" };

/** "Sửa việc" over the screen it was opened from. */
export default async function EditTaskModal({ params }: PageProps<"/tasks/[id]/edit">) {
  return <EditTaskScreen id={(await params).id} />;
}
