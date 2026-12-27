"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { CalendarDto, TaskDto, TaskGroupsDto } from "@/server/dtos/task";
import type { Kept } from "@/lib/kept-answers";
import { snowParty } from "@/lib/snow-party";
import * as tasks from "@/services/tasks";
import { useSnowParties } from "./use-palette";
import type { CreateTaskRequest, UpdateTaskRequest } from "@/shared/task-schema";

export const taskKeys = {
  all: ["tasks"] as const,
  groups: (q: { ownerId?: string; labelId?: string }) => ["tasks", "groups", q.ownerId ?? "me", q.labelId ?? "all"] as const,
  calendar: (q: { ownerId?: string; from: string; to: string }) =>
    ["tasks", "calendar", q.ownerId ?? "me", q.from, q.to] as const,
  detail: (id: string) => ["tasks", "detail", id] as const,
  completed: ["tasks", "completed"] as const,
  labels: (ownerId?: string) => ["labels", ownerId ?? "me"] as const,
};

export const groupsQuery = (q: { ownerId?: string; labelId?: string }) => ({
  queryKey: taskKeys.groups(q),
  queryFn: () => tasks.getTaskGroups(q),
});

export function useTaskGroups(q: { ownerId?: string; labelId?: string }) {
  return useQuery({
    ...groupsQuery(q),
    // Another label of the same person: what is on screen stays until the new list is there.
    placeholderData: (previous, query) => (query?.queryKey[2] === (q.ownerId ?? "me") ? previous : undefined),
    meta: { elsewhere: (client: QueryClient) => groupsOfLabel(client, q) },
  });
}

/** The tasks with a label, from those of all labels: what stands in for them without a connection. */
function groupsOfLabel(client: QueryClient, { ownerId, labelId }: { ownerId?: string; labelId?: string }): Kept<TaskGroupsDto> | undefined {
  const all = client.getQueryState<TaskGroupsDto>(taskKeys.groups({ ownerId }));
  if (!labelId || !all?.data) return undefined;
  const [overdue, today, upcoming] = [all.data.overdue, all.data.today, all.data.upcoming].map((list) =>
    list.filter((task) => task.label?.id === labelId),
  );
  return { data: { ...all.data, overdue, today, upcoming, progress: progressOf(today) }, at: all.dataUpdatedAt };
}

const progressOf = (today: TaskDto[]) => ({ done: today.filter((t) => t.status === "done").length, total: today.length });

/** The part of today's tasks that are done, from 0 to 1. It never asks for them: a screen that shows them does. */
export function useDoneShare(): number {
  const { data } = useQuery({
    ...groupsQuery({}),
    enabled: false,
    select: ({ progress: { done, total } }) => (total ? done / total : 0),
  });
  return data ?? 0;
}

export const calendarQuery = (q: { ownerId?: string; from: string; to: string }) => ({
  queryKey: taskKeys.calendar(q),
  queryFn: () => tasks.getCalendar(q),
});

/** UC-15/UC-16: tasks around [from, to] of the person being viewed. Stays on screen while the next range loads. */
export function useCalendar(q: { ownerId?: string; from: string; to: string }) {
  return useQuery({
    ...calendarQuery(q),
    placeholderData: (previous) => previous,
    meta: { elsewhere: (client: QueryClient) => rangeAround(client, q) },
  });
}

/** The last calendar that was read with all these days in it. */
function rangeAround(client: QueryClient, { ownerId, from, to }: { ownerId?: string; from: string; to: string }): Kept<CalendarDto> | undefined {
  return client
    .getQueryCache()
    .findAll({ queryKey: ["tasks", "calendar", ownerId ?? "me"] })
    .filter(({ queryKey: [, , , first, last], state }) => state.data && (first as string) <= from && to <= (last as string))
    .map(({ state }) => ({ data: state.data as CalendarDto, at: state.dataUpdatedAt }))
    .sort((a, b) => b.at - a.at)[0];
}

/** A task that is already in a list on screen opens at once, while the current version loads. */
export function useTask(id: string) {
  const client = useQueryClient();
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: () => tasks.getTask(id),
    placeholderData: () => listedTask(client, id)?.data,
    meta: { elsewhere: (client: QueryClient) => listedTask(client, id) },
  });
}

/** The task as one of the lists has it, and when that list was read. */
function listedTask(client: QueryClient, id: string): Kept<TaskDto> | undefined {
  const states = <T>(kind: string) =>
    client
      .getQueryCache()
      .findAll({ queryKey: ["tasks", kind] })
      .map(({ state }) => ({ list: state.data as T | undefined, at: state.dataUpdatedAt }));
  return [
    ...states<TaskGroupsDto>("groups").map(({ list, at }) => ({ tasks: list && [...list.overdue, ...list.today, ...list.upcoming], at })),
    ...states<CalendarDto>("calendar").map(({ list, at }) => ({ tasks: list?.tasks, at })),
    ...states<TaskDto[]>("search").map(({ list, at }) => ({ tasks: list, at })),
  ].flatMap(({ tasks = [], at }) => tasks.filter((t) => t.id === id).map((data) => ({ data, at })))[0];
}

export function useLabels(ownerId?: string) {
  return useQuery({ queryKey: taskKeys.labels(ownerId), queryFn: () => tasks.getLabels(ownerId), staleTime: 60_000 });
}

/** Applies fn to the task in every cached list and detail. */
function patchCachedTask(client: QueryClient, id: string, fn: (t: TaskDto) => TaskDto) {
  client.setQueriesData<TaskGroupsDto>({ queryKey: ["tasks", "groups"] }, (old) => {
    if (!old) return old;
    const map = (list: TaskDto[]) => list.map((t) => (t.id === id ? fn(t) : t));
    const today = map(old.today);
    return {
      ...old,
      overdue: map(old.overdue),
      today,
      upcoming: map(old.upcoming),
      progress: progressOf(today),
    };
  });
  client.setQueriesData<CalendarDto>({ queryKey: ["tasks", "calendar"] }, (old) =>
    old && { ...old, tasks: old.tasks.map((t) => (t.id === id ? fn(t) : t)) },
  );
  client.setQueryData<TaskDto>(taskKeys.detail(id), (old) => old && fn(old));
}

/** The details of a task can also be open over the statistics. */
const refreshTasks = (client: QueryClient) =>
  Promise.all([client.invalidateQueries({ queryKey: taskKeys.all }), client.invalidateQueries({ queryKey: ["stats"] })]);

/** UC-07 tick and 1a untick, shown at once and rolled back on error. */
export function useSetTaskDone() {
  const client = useQueryClient();
  const parties = useSnowParties();
  const toDo = () => {
    const progress = client.getQueryData<TaskGroupsDto>(taskKeys.groups({}))?.progress;
    return progress && progress.total - progress.done;
  };
  return useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      done ? tasks.completeTask(id).then((r) => r.task) : tasks.uncompleteTask(id),
    onMutate: async ({ id, done }) => {
      await client.cancelQueries({ queryKey: taskKeys.all });
      const snapshot = client.getQueriesData({ queryKey: taskKeys.all });
      const before = toDo();
      patchCachedTask(client, id, (t) => ({ ...t, status: done ? "done" : "todo" }));
      // The last one of today.
      if (parties && before && toDo() === 0) snowParty();
      return { snapshot };
    },
    onError: (_e, _v, ctx) => ctx?.snapshot.forEach(([key, data]) => client.setQueryData(key, data)),
    onSettled: () => refreshTasks(client),
  });
}

/** UC-10. */
export function useToggleSubtask(taskId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ subtaskId, isDone }: { subtaskId: string; isDone: boolean }) =>
      tasks.toggleSubtask(taskId, subtaskId, isDone),
    onMutate: ({ subtaskId, isDone }) => {
      const before = client.getQueryData<TaskDto>(taskKeys.detail(taskId));
      patchCachedTask(client, taskId, (t) => ({
        ...t,
        subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, isDone } : s)),
      }));
      return { before };
    },
    onError: (_e, _v, ctx) => ctx?.before && client.setQueryData(taskKeys.detail(taskId), ctx.before),
    onSettled: () => client.invalidateQueries({ queryKey: taskKeys.all }),
  });
}

export function useCreateTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTaskRequest) => tasks.createTask(body),
    onSuccess: (task) => {
      client.setQueryData(taskKeys.detail(task.id), task);
      return Promise.all([
        client.invalidateQueries({ queryKey: ["tasks", "groups"] }),
        client.invalidateQueries({ queryKey: ["tasks", "calendar"] }),
      ]);
    },
  });
}

export function useUpdateTask(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateTaskRequest) => tasks.updateTask(id, body),
    onSuccess: (task) => {
      client.setQueryData(taskKeys.detail(id), task);
      return refreshTasks(client);
    },
  });
}

/** How many tasks "Xóa việc đã hoàn thành" would delete. */
export function useCompletedCount() {
  return useQuery({ queryKey: taskKeys.completed, queryFn: tasks.countCompletedTasks });
}

/** UC-36. */
export function useDeleteCompletedTasks() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: tasks.deleteCompletedTasks,
    // They were also in the counts of the labels, on the sessions and in the statistics.
    onSuccess: () =>
      Promise.all(["tasks", "labels", "timer", "stats"].map((name) => client.invalidateQueries({ queryKey: [name] }))),
  });
}

/** UC-12–UC-14: label changes also change how tasks and statistics show (name, colour, none). */
export function useLabelMutations() {
  const client = useQueryClient();
  const refresh = () => Promise.all(["labels", "tasks", "stats"].map((name) => client.invalidateQueries({ queryKey: [name] })));
  return {
    create: useMutation({ mutationFn: tasks.createLabel, onSuccess: refresh }),
    update: useMutation({
      mutationFn: ({ id, ...body }: { id: string; name: string; color: string }) => tasks.updateLabel(id, body),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => tasks.deleteLabel(id), onSuccess: refresh }),
  };
}
