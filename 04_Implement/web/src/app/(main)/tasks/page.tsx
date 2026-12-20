import type { Metadata } from "next";
import { TaskListScreen } from "@/components/tasks/task-list-screen";

export const metadata: Metadata = { title: "Hôm nay · Cúp pồ" };

export default function TasksPage() {
  return <TaskListScreen />;
}
