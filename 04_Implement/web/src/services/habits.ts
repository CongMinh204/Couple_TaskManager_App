import type { HabitDetailDto, HabitDto, HabitListDto } from "@/server/dtos/habit";
import type { CheckInRequest, HabitRequest } from "@/shared/habit-schema";
import { api, queryString } from "./api-client";

export const getHabits = (ownerId?: string) => api<HabitListDto>(`/api/habits${queryString({ ownerId })}`);
export const getHabit = (id: string, month?: string) => api<HabitDetailDto>(`/api/habits/${id}${queryString({ month })}`);
export const createHabit = (body: HabitRequest) => api<HabitDto>("/api/habits", { method: "POST", json: body });
export const updateHabit = (id: string, body: HabitRequest) => api<HabitDto>(`/api/habits/${id}`, { method: "PATCH", json: body });
export const checkInHabit = (id: string, body: CheckInRequest) =>
  api<HabitDto>(`/api/habits/${id}/check-ins`, { method: "POST", json: body });
export const archiveHabit = (id: string, archived: boolean) =>
  api<null>(`/api/habits/${id}/archive`, { method: "PATCH", json: { archived } });
export const deleteHabit = (id: string) => api<null>(`/api/habits/${id}`, { method: "DELETE" });
