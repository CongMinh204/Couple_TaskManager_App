import type { Metadata } from "next";
import { TaskDetailScreen } from "@/components/tasks/task-detail-screen";

export const metadata: Metadata = { title: "Chi tiết việc · Cúp pồ" };

export default async function TaskPage({ params }: PageProps<"/tasks/[id]">) {
  const { id } = await params;
  return <TaskDetailScreen id={id} />;
}
