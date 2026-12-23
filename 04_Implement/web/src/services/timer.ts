import type { FocusHistoryDto, HistoryPeriod, PartnerTimerDto, TimerAction, TimerStateDto } from "@/server/dtos/timer";
import type { StartTimerRequest } from "@/shared/timer-schema";
import { api, queryString } from "./api-client";

export const getTimerState = () => api<TimerStateDto>("/api/timer/active");
export const getPartnerTimer = () => api<PartnerTimerDto>("/api/timer/partner");
export const startSession = (body: StartTimerRequest) =>
  api<TimerStateDto>("/api/timer/sessions", { method: "POST", json: body });
export const changeSession = (id: string, action: TimerAction) =>
  api<TimerStateDto>(`/api/timer/sessions/${id}/${action}`, { method: "POST" });
export const getFocusHistory = (q: { ownerId?: string; period: HistoryPeriod; date?: string }) =>
  api<FocusHistoryDto>(`/api/timer/sessions${queryString(q)}`);
export const moveSession = (id: string, taskId: string | null) =>
  api<null>(`/api/timer/sessions/${id}`, { method: "PATCH", json: { taskId } });
export const deleteSessionUrl = (id: string) => `/api/timer/sessions/${id}`;
