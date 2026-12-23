"use client";

import { useSyncExternalStore } from "react";
import type { PartnerDto } from "@/server/dtos/session";
import { useSession } from "./use-account";

/** "Của tôi" or "Của (partner's name)" (UC-03), shared by every tab for this browser tab's session. */
type Viewing = "me" | "partner";
const KEY = "cuppo-viewing";
const listeners = new Set<() => void>();

function read(): Viewing {
  try {
    return sessionStorage.getItem(KEY) === "partner" ? "partner" : "me";
  } catch {
    return "me";
  }
}

export function setViewing(v: Viewing) {
  try {
    sessionStorage.setItem(KEY, v);
  } catch {
    // Private mode without storage: the switch still works until reload.
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/**
 * Whose data the current tab shows. Falls back to the user's own view when there is no
 * partner (BR-42), for example right after unpairing.
 */
export function useViewing(): { viewing: Viewing; partner: PartnerDto | null; ownerId: string | undefined; readOnly: boolean } {
  const stored = useSyncExternalStore(subscribe, read, () => "me" as Viewing);
  const partner = useSession().data?.partner ?? null;
  const viewing = partner ? stored : "me";
  return { viewing, partner, ownerId: viewing === "partner" ? partner?.id : undefined, readOnly: viewing === "partner" };
}
