import { TodayMonth } from "@/components/tasks/today-month";

/** "Hôm nay" and the screens under it: search, a task, its form. */
export default function TasksLayout({ children }: LayoutProps<"/tasks">) {
  return (
    <>
      <TodayMonth />
      {children}
    </>
  );
}
