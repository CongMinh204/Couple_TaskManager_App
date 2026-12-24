import type { CompareDto, DayRange, LabelFocusDto, LabelTaskDto, StatisticsDto, StatSpan } from "@/server/dtos/statistics";
import { api, queryString } from "./api-client";

export const getStatistics = (q: { ownerId?: string } & StatSpan) => api<StatisticsDto>(`/api/statistics${queryString(q)}`);
/** `ownerId` is the partner. */
export const getComparison = (q: { ownerId: string } & StatSpan) => api<CompareDto>(`/api/statistics/compare${queryString(q)}`);

/** `labels`: ids with commas between them, or `NO_LABEL`. */
export type LabelAsked = { ownerId?: string; labels: string } & DayRange;

export const getLabelTasks = (q: LabelAsked) => api<LabelTaskDto[]>(`/api/statistics/completed${queryString(q)}`);
export const getLabelFocus = (q: LabelAsked) => api<LabelFocusDto[]>(`/api/statistics/focus${queryString(q)}`);
