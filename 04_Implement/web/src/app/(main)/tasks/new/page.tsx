import type { Metadata } from "next";
import { NewTaskScreen } from "@/components/tasks/task-form-screens";
import { TaskListScreen } from "@/components/tasks/task-list-screen";
import { dateParam } from "@/lib/dates";

export const metadata: Metadata = { title: "Thêm việc · Cúp pồ" };

/** The address opened directly. Links inside the app show the form over the current screen (`@modal`). */
export default async function NewTaskPage({ searchParams }: PageProps<"/tasks/new">) {
  return (
    <>
      <TaskListScreen />
      <NewTaskScreen date={dateParam((await searchParams).date)} fallback="/tasks" />
    </>
  );
}
