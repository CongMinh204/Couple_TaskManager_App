import { NewTaskScreen } from "@/components/tasks/task-form-screens";
import { PageTitle } from "@/components/ui/page-title";
import { dateParam } from "@/lib/dates";

/** "Thêm việc" over the screen it was opened from (mockup "Web · Thêm việc"). */
export default async function NewTaskModal({ searchParams }: PageProps<"/tasks/new">) {
  return (
    <>
      <PageTitle of="newTask" />
      <NewTaskScreen date={dateParam((await searchParams).date)} />
    </>
  );
}
