"use client";

import { useSyncExternalStore } from "react";
import { changeTo, closeLayer, openAt, subscribeAddress } from "@/lib/address";

/** Details of a task as a popup over the screen it was opened from. Which one is in the hash: "#task/(id)". */
const LAYER = "task";
const HASH = `#${LAYER}/`;

const readHash = () => window.location.hash;
const behind = () => window.location.pathname + window.location.search;

/** Null while no task is open. */
export function useOpenTask(): string | null {
  const hash = useSyncExternalStore(subscribeAddress, readHash, () => "");
  return hash.startsWith(HASH) ? hash.slice(HASH.length) : null;
}

export const openTask = (id: string) => openAt(LAYER, HASH + id);
export const closeTask = () => closeLayer(LAYER, behind());
/** For a link that takes the place of the popup: Back then returns to the screen behind it. */
export const leaveTask = () => changeTo(behind());
