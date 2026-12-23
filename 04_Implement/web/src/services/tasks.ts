import type {
  CalendarDto,
  CompleteTaskResultDto,
  CountedLabelDto,
  DeleteScope,
  LabelDto,
  SubtaskDto,
  TaskDto,
  TaskGroupsDto,
} from "@/server/dtos/task";
import type { CreateTaskRequest, UpdateTaskRequest } from "@/shared/task-schema";
import { api, queryString } from "./api-client";

export const getTaskGroups = (q: { ownerId?: string; labelId?: string }) => api<TaskGroupsDto>(`/api/tasks${queryString(q)}`);
export const getCalendar = (q: { from: string; to: string; ownerId?: string }) =>
  api<CalendarDto>(`/api/calendar${queryString(q)}`);
export const getTask = (id: string) => api<TaskDto>(`/api/tasks/${id}`);
export const createTask = (body: CreateTaskRequest) => api<TaskDto>("/api/tasks", { method: "POST", json: body });
export const updateTask = (id: string, body: UpdateTaskRequest) =>
  api<TaskDto>(`/api/tasks/${id}`, { method: "PATCH", json: body });
export const completeTask = (id: string) => api<CompleteTaskResultDto>(`/api/tasks/${id}/complete`, { method: "POST" });
export const uncompleteTask = (id: string) => api<TaskDto>(`/api/tasks/${id}/complete`, { method: "DELETE" });
export const deleteTaskUrl = (id: string, scope: DeleteScope) => `/api/tasks/${id}?scope=${scope}`;
export const toggleSubtask = (taskId: string, subtaskId: string, isDone: boolean) =>
  api<SubtaskDto>(`/api/tasks/${taskId}/subtasks/${subtaskId}`, { method: "PATCH", json: { isDone } });
export const countCompletedTasks = () => api<{ count: number }>("/api/tasks/completed");
export const deleteCompletedTasks = () => api<{ count: number }>("/api/tasks/completed", { method: "DELETE" });
export const getLabels = (ownerId?: string) => api<CountedLabelDto[]>(`/api/labels${queryString({ ownerId })}`);
export const searchTasks = (q: { keyword: string; ownerId?: string; status?: "todo" | "done"; labelId?: string }) =>
  api<TaskDto[]>(`/api/tasks/search${queryString({ ...q })}`);
export const createLabel = (body: { name: string; color: string }) => api<LabelDto>("/api/labels", { method: "POST", json: body });
export const updateLabel = (id: string, body: { name: string; color: string }) =>
  api<LabelDto>(`/api/labels/${id}`, { method: "PATCH", json: body });
export const deleteLabel = (id: string) => api<null>(`/api/labels/${id}`, { method: "DELETE" });
