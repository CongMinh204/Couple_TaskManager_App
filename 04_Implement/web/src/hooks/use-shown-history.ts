"use client";

import { useSearchParams } from "next/navigation";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { dateParam } from "@/lib/dates";
import { focusShares } from "@/lib/focus-history";
import { localDate } from "@/lib/task-groups";
import { periodRange } from "@/lib/timer";
import type { HistoryPeriod } from "@/server/dtos/timer";
import { useSession, useSettings } from "./use-account";
import { useFocusHistory } from "./use-timer";
import { useViewing } from "./use-viewing";

const PERIODS: HistoryPeriod[] = ["day", "week", "month"];

export interface HistoryPlace {
  period: HistoryPeriod;
  /** Without one: the latest day, week or month with a session. */
  date?: string;
  /** Key of the row whose sessions are open. */
  row?: string;
}

/** The part of an address after its path. */
export function historyAddress({ period, date, row }: HistoryPlace): string {
  const params = new URLSearchParams({ period });
  if (date) params.set("date", date);
  if (row) params.set("row", row);
  return `?${params}`;
}

/**
 * The day, week or month of Focus History that the address names (SC-08, UC-24), of the person being viewed.
 * Sessions behind the Undo bar are left out.
 */
export function useShownHistory() {
  const params = useSearchParams();
  const me = useSession().data;
  const timeZone = me?.timeZone ?? "UTC";
  const weekStart = useSettings().data?.settings.weekStart ?? 1;
  const { ownerId, readOnly } = useViewing();
  const { isHidden } = usePendingDeletes();

  const place: HistoryPlace = {
    period: PERIODS.find((p) => p === params.get("period")) ?? "day",
    date: dateParam(params.get("date")),
    row: params.get("row") ?? undefined,
  };
  const { data, isPending, isError } = useFocusHistory({ ownerId, period: place.period, date: place.date });

  const today = localDate(new Date(), timeZone);
  const range = data ?? (place.date ? periodRange(place.period, place.date, weekStart) : undefined);
  // Not before the time zone is known: it may be another day there.
  const isPeriod = (back: number) => !!me && range?.from === periodRange(place.period, today, weekStart, back).from;
  const sessions = (data?.sessions ?? []).filter((s) => !isHidden(s));
  return {
    place,
    /** First and last day; not known yet while the latest ones are asked for. */
    range,
    isCurrent: isPeriod(0),
    isPrevious: isPeriod(1),
    /** Days to go to with the arrows: these skip what is empty, up to today. */
    earlier: data?.previous ?? undefined,
    later: data ? (data.next ?? (data.to < today ? today : undefined)) : undefined,
    /** There is a session somewhere. */
    hasAny: !!data?.latest,
    sessions,
    shares: focusShares(sessions),
    readOnly: readOnly || !!data?.readOnly,
    today,
    timeZone,
    isPending,
    isError,
  };
}

export type ShownHistory = ReturnType<typeof useShownHistory>;
