import type { CalendarDto, CompleteTaskResultDto, DeleteScope, LabelDto, SubtaskDto, TaskDto, TaskGroupsDto } from "@/server/dtos/task";
import type { CreateTaskRequest, UpdateTaskRequest } from "@/shared/task-schema";
import { api } from "./api-client";

function qs(params: Record<string, string | undefined>) {
  const s = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1])).toString();
  return s ? `?${s}` : "";
}

export const getTaskGroups = (q: { ownerId?: string; labelId?: string }) => api<TaskGroupsDto>(`/api/tasks${qs(q)}`);
export const getCalendar = (q: { from: string; to: string; ownerId?: string }) =>
  api<CalendarDto>(`/api/calendar${qs(q)}`);
export const getTask = (id: string) => api<TaskDto>(`/api/tasks/${id}`);
export const createTask = (body: CreateTaskRequest) => api<TaskDto>("/api/tasks", { method: "POST", json: body });
export const updateTask = (id: string, body: UpdateTaskRequest) =>
  api<TaskDto>(`/api/tasks/${id}`, { method: "PATCH", json: body });
export const completeTask = (id: string) => api<CompleteTaskResultDto>(`/api/tasks/${id}/complete`, { method: "POST" });
export const uncompleteTask = (id: string) => api<TaskDto>(`/api/tasks/${id}/complete`, { method: "DELETE" });
export const deleteTaskUrl = (id: string, scope: DeleteScope) => `/api/tasks/${id}?scope=${scope}`;
export const deleteTask = (id: string, scope: DeleteScope) => api<null>(deleteTaskUrl(id, scope), { method: "DELETE" });
export const toggleSubtask = (taskId: string, subtaskId: string, isDone: boolean) =>
  api<SubtaskDto>(`/api/tasks/${taskId}/subtasks/${subtaskId}`, { method: "PATCH", json: { isDone } });
export const getLabels = (ownerId?: string) => api<LabelDto[]>(`/api/labels${qs({ ownerId })}`);
export const searchTasks = (q: { keyword: string; ownerId?: string; status?: "todo" | "done"; labelId?: string }) =>
  api<TaskDto[]>(`/api/tasks/search${qs({ ...q })}`);
export const createLabel = (body: { name: string; color: string }) => api<LabelDto>("/api/labels", { method: "POST", json: body });
export const updateLabel = (id: string, body: { name: string; color: string }) =>
  api<LabelDto>(`/api/labels/${id}`, { method: "PATCH", json: body });
export const deleteLabel = (id: string) => api<null>(`/api/labels/${id}`, { method: "DELETE" });
