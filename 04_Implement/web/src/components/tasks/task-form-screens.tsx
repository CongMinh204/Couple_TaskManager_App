"use client";

import { useRouter } from "next/navigation";
import { FormDialog } from "@/components/ui/dialog";
import { message } from "@/constants/messages";
import { useSession, useSettings } from "@/hooks/use-account";
import { useTask } from "@/hooks/use-tasks";
import { localDate } from "@/lib/task-groups";
import { emptyForm, formFromTask, TaskForm } from "./task-form";

/**
 * Both forms open over the screen they were called from (route slot `@modal`) and go back to it.
 * When the address itself was loaded there is nothing to go back to: `fallback` is shown instead.
 */
function useLeave(fallback?: string) {
  const router = useRouter();
  return () => (fallback ? router.replace(fallback) : router.back());
}

/** UC-05: the date defaults to today (or the calendar day, UC-17), the lead time to the Settings default. */
export function NewTaskScreen({ date, fallback }: { date?: string; fallback?: string }) {
  const leave = useLeave(fallback);
  const session = useSession();
  const settings = useSettings();
  if (!session.data || !settings.data) return null;
  const { timeZone } = session.data;
  const now = new Date();
  return (
    <TaskForm
      onClose={leave}
      initial={emptyForm(date ?? localDate(now, timeZone), settings.data.settings.defaultLeadMinutes, now, timeZone)}
    />
  );
}

/** UC-06: only the owner edits. */
export function EditTaskScreen({ id, fallback }: { id: string; fallback?: string }) {
  const leave = useLeave(fallback);
  const session = useSession();
  const task = useTask(id);
  if (task.isError || (session.data && task.data && task.data.ownerId !== session.data.id)) {
    return (
      <FormDialog title="Sửa việc" onClose={leave}>
        <p className="py-6 text-center text-ink-muted">{task.isError ? "Việc này không còn nữa." : message("MSG18")}</p>
      </FormDialog>
    );
  }
  if (!session.data || !task.data) return null;
  return (
    <TaskForm
      key={task.data.id}
      onClose={leave}
      task={task.data}
      initial={formFromTask(task.data, session.data.timeZone)}
    />
  );
}
