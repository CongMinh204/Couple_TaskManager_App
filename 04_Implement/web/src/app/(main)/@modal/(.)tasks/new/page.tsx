import type { Metadata } from "next";
import { NewTaskScreen } from "@/components/tasks/task-form-screens";
import { dateParam } from "@/lib/dates";

export const metadata: Metadata = { title: "Thêm việc · Cúp pồ" };

/** "Thêm việc" over the screen it was opened from (mockup "Web · Thêm việc"). */
export default async function NewTaskModal({ searchParams }: PageProps<"/tasks/new">) {
  return <NewTaskScreen date={dateParam((await searchParams).date)} />;
}
