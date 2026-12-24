import type { CompareDto, StatisticsDto, StatPeriod } from "@/server/dtos/statistics";
import { api, queryString } from "./api-client";

export const getStatistics = (q: { ownerId?: string; period: StatPeriod }) =>
  api<StatisticsDto>(`/api/statistics${queryString(q)}`);
/** `ownerId` is the partner. */
export const getComparison = (q: { ownerId: string; period: StatPeriod }) =>
  api<CompareDto>(`/api/statistics/compare${queryString(q)}`);
