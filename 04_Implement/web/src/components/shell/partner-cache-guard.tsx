"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useSession } from "@/hooks/use-account";
import { keepFor } from "@/lib/kept-answers";

/**
 * BR-41: when the partner changes (unpaired on the other device, or paired with someone else),
 * everything cached about people is cleared, in memory and on the device; screens that are open load again.
 * In memory only a change between loaded sessions counts: the first load is not one.
 */
export function PartnerCacheGuard() {
  const client = useQueryClient();
  const me = useSession().data;
  const id = me?.id;
  const partnerId = me ? (me.partner?.id ?? null) : undefined;
  const last = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!id || partnerId === undefined) return;
    void keepFor(id, partnerId ?? undefined, client);
    if (last.current !== undefined && last.current !== partnerId) {
      void client.resetQueries({ predicate: (q) => ["partner", "tasks", "labels", "timer", "habits", "stats", "pairing"].includes(q.queryKey[0] as string) });
    }
    last.current = partnerId;
  }, [client, id, partnerId]);
  return null;
}
