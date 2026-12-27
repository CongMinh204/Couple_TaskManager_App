"use client";

import { useQuery } from "@tanstack/react-query";
import type { StatisticsDto, StatSpan } from "@/server/dtos/statistics";
import { getComparison, getLabelFocus, getLabelTasks, getStatistics, type LabelAsked } from "@/services/statistics";
import { useSession } from "./use-account";
import { useViewing } from "./use-viewing";

export const statKeys = { all: ["stats"] as const };

export type Who = "me" | "partner";

/** What the screen shows, with what it is about: the last numbers stay until the new ones are there. */
export interface ShownStats {
  span: StatSpan;
  /** Set when the partner is among the people. */
  partnerId?: string;
  people: { who: Who; stats: StatisticsDto }[];
}

/** The numbers of one person, or with `other` those of both. */
export const statisticsQuery = (span: StatSpan, ownerId?: string, other?: string) => ({
  queryKey: [...statKeys.all, other ? "both" : "one", other ?? ownerId ?? "me", span],
  queryFn: async (): Promise<ShownStats> => {
    if (!other) {
      const stats = await getStatistics({ ownerId, ...span });
      return { span, partnerId: ownerId, people: [{ who: ownerId ? "partner" : "me", stats }] };
    }
    const both = await getComparison({ ownerId: other, ...span });
    return { span, partnerId: other, people: (["me", "partner"] as const).map((who) => ({ who, stats: both[who] })) };
  },
});

/** UC-33 for the person being viewed, or UC-34 for both. */
export function useStatistics(span: StatSpan, compare: boolean) {
  const session = useSession();
  const { partner, ownerId } = useViewing();
  return useQuery({
    ...statisticsQuery(span, ownerId, compare ? partner?.id : undefined),
    // Not those of a former partner (BR-41).
    placeholderData: (last) => (last?.partnerId && last.partnerId !== partner?.id ? undefined : last),
    enabled: session.isSuccess,
  });
}

/** The completed tasks behind a label, the last one first. */
export const useLabelTasks = (asked: LabelAsked, enabled: boolean) =>
  useQuery({ queryKey: [...statKeys.all, "completed", asked], queryFn: () => getLabelTasks(asked), enabled });

/** Where the focus time behind a label went. */
export const useLabelFocus = (asked: LabelAsked, enabled: boolean) =>
  useQuery({ queryKey: [...statKeys.all, "focus", asked], queryFn: () => getLabelFocus(asked), enabled });
