import type { Metadata } from "next";
import { EditTaskScreen } from "@/components/tasks/task-form-screens";

export const metadata: Metadata = { title: "Sửa việc · Cúp pồ" };

export default async function EditTaskPage({ params }: PageProps<"/tasks/[id]/edit">) {
  const { id } = await params;
  return <EditTaskScreen id={id} />;
}
