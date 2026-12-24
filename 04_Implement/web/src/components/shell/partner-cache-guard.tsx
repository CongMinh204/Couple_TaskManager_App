"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useSession } from "@/hooks/use-account";

/** Removes the answers about anyone but the partner that the service worker keeps ("apis" is Serwist's name). */
async function dropStoredAnswers(partnerId: string | null) {
  if (!("caches" in window)) return;
  const cache = await caches.open("apis");
  for (const request of await cache.keys()) {
    const ownerId = new URL(request.url).searchParams.get("ownerId");
    if (ownerId && ownerId !== partnerId) await cache.delete(request);
  }
}

/**
 * BR-41: when the partner changes (unpaired on the other device, or paired with someone else),
 * everything cached about people is cleared; screens that are open load again.
 * In memory only a change between loaded sessions counts: the first load is not one.
 */
export function PartnerCacheGuard() {
  const client = useQueryClient();
  const session = useSession();
  const partnerId = session.data ? (session.data.partner?.id ?? null) : undefined;
  const last = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (partnerId === undefined) return;
    dropStoredAnswers(partnerId).catch(() => {}); // Storage is blocked: nothing is kept there either.
    if (last.current !== undefined && last.current !== partnerId) {
      void client.resetQueries({ predicate: (q) => ["partner", "tasks", "labels", "timer", "habits", "stats", "pairing"].includes(q.queryKey[0] as string) });
    }
    last.current = partnerId;
  }, [client, partnerId]);
  return null;
}
