"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useSession } from "@/hooks/use-account";

/**
 * BR-41: when the partner changes (unpaired on the other device, or paired with someone else),
 * everything cached about people is cleared; screens that are open load again.
 * Only compares loaded sessions: the first load is not a change.
 */
export function PartnerCacheGuard() {
  const client = useQueryClient();
  const session = useSession();
  const partnerId = session.data ? (session.data.partner?.id ?? null) : undefined;
  const last = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (partnerId === undefined) return;
    if (last.current !== undefined && last.current !== partnerId) {
      void client.resetQueries({ predicate: (q) => ["partner", "tasks", "labels", "pairing"].includes(q.queryKey[0] as string) });
    }
    last.current = partnerId;
  }, [client, partnerId]);
  return null;
}
