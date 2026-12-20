import type { Metadata } from "next";
import { NewTaskScreen } from "@/components/tasks/task-form-screens";

export const metadata: Metadata = { title: "Thêm việc · Cúp pồ" };

export default async function NewTaskPage({ searchParams }: PageProps<"/tasks/new">) {
  const { date } = await searchParams;
  return <NewTaskScreen date={typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined} />;
}
