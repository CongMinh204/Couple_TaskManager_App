"use client";

import { useState, type ReactNode } from "react";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { Icon } from "@/components/ui/icons";
import { SelectField } from "@/components/ui/select-field";
import { useTaskGroups } from "@/hooks/use-tasks";
import { useTexts } from "@/i18n/use-texts";
import { taskToContinue } from "@/lib/timer";
import type { TaskDto } from "@/server/dtos/task";
import type { TimerSessionDto } from "@/server/dtos/timer";

export const card = "flex items-center gap-3 rounded-xl border border-hairline bg-surface p-3";

/** What a card under the timer says: `label` in small, and the task. */
export function TaskCard({ label, title }: { label: string; title: string }) {
  return (
    <>
      <span className="text-ink-muted">
        <Icon name="today" />
      </span>
      <span className="min-w-0 flex-1 break-words">
        <span className="block text-xs text-ink-muted">{label}</span>
        {title}
      </span>
      <Icon name="chevron" size={16} />
    </>
  );
}

export const half = "flex min-w-0 flex-col gap-1 rounded-xl border border-hairline bg-surface p-3 text-left";

/** One of two cards beside each other: whose it is, in small with their picture, and under it what. */
export function Half({ picture, label, children, after }: { picture: ReactNode; label: string; children: ReactNode; after?: ReactNode }) {
  return (
    <>
      <span className="flex w-full items-center gap-2 text-xs text-ink-muted">
        {picture}
        <span className="line-clamp-2 min-w-0 flex-1 wrap-break-word">{label}</span>
      </span>
      <span className="flex w-full items-center gap-2">
        <span className="line-clamp-2 min-w-0 flex-1 wrap-break-word">{children}</span>
        {after}
      </span>
    </>
  );
}

/** The task of the next focus session: the one that was picked, else the one to go on with. */
export function useFocusTask(recent: TimerSessionDto[], asked?: string) {
  const t = useTexts();
  const { isHidden } = usePendingDeletes();
  const taskGroups = useTaskGroups({});
  const groups = taskGroups.data;
  // undefined: nothing was picked here; "": no task.
  const [picked, pick] = useState(asked);

  const todo: [string, TaskDto[]][] = groups
    ? [
        [t.tasks.groups.overdue, groups.overdue],
        [t.tasks.groups.today, groups.today.filter((task) => task.status === "todo")],
        [t.tasks.groups.upcoming, groups.upcoming],
      ]
    : [];
  const tasks = todo.flatMap(([group, list]) => list.filter((task) => !isHidden(task)).map((task) => ({ ...task, group })));
  const wanted = picked ?? taskToContinue(recent)?.id;
  return { tasks, chosen: tasks.find((task) => task.id === wanted), pick, isLoading: !!wanted && taskGroups.isPending };
}

export function FocusTaskField({
  task,
  onPick,
  picture,
}: {
  task: ReturnType<typeof useFocusTask>;
  /** What else a pick does. */
  onPick?: (id: string) => void;
  /** Of the user, when it stands beside what the partner is at. */
  picture?: ReactNode;
}) {
  const t = useTexts();
  const title = task.chosen?.title ?? t.timer.noTask;
  return (
    <SelectField
      label={t.timer.task}
      value={task.chosen?.id ?? ""}
      options={[{ value: "", label: t.timer.noTask }, ...task.tasks.map(({ id, title, group }) => ({ value: id, label: title, group }))]}
      onChange={(id) => {
        task.pick(id);
        onPick?.(id);
      }}
      side={picture ? "left" : undefined}
      minWidth={picture ? 260 : undefined}
      className={picture ? half : `${card} text-left`}
    >
      {picture ? (
        <Half picture={picture} label={t.timer.together.myTask} after={<Icon name="chevron" size={16} />}>
          {title}
        </Half>
      ) : (
        <TaskCard label={t.timer.task} title={title} />
      )}
    </SelectField>
  );
}
