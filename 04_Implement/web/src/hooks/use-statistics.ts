"use client";

import { useQuery } from "@tanstack/react-query";
import type { StatisticsDto, StatPeriod } from "@/server/dtos/statistics";
import { getComparison, getStatistics } from "@/services/statistics";
import { useSession } from "./use-account";
import { useViewing } from "./use-viewing";

export const statKeys = { all: ["stats"] as const };

export type Who = "me" | "partner";

/** What the screen shows, with what it is about: the last numbers stay until the new ones are there. */
export interface ShownStats {
  period: StatPeriod;
  /** Set when the partner is among the people. */
  partnerId?: string;
  people: { who: Who; stats: StatisticsDto }[];
}

/** UC-33 for the person being viewed, or UC-34 for both. */
export function useStatistics(period: StatPeriod, compare: boolean) {
  const session = useSession();
  const { partner, ownerId } = useViewing();
  const other = compare ? partner?.id : undefined;
  return useQuery({
    queryKey: [...statKeys.all, other ? "both" : "one", other ?? ownerId ?? "me", period],
    queryFn: async (): Promise<ShownStats> => {
      if (!other) {
        const stats = await getStatistics({ ownerId, period });
        return { period, partnerId: ownerId, people: [{ who: ownerId ? "partner" : "me", stats }] };
      }
      const both = await getComparison({ ownerId: other, period });
      return { period, partnerId: other, people: (["me", "partner"] as const).map((who) => ({ who, stats: both[who] })) };
    },
    // Not those of a former partner (BR-41).
    placeholderData: (last) => (last?.partnerId && last.partnerId !== partner?.id ? undefined : last),
    enabled: session.isSuccess,
  });
}
