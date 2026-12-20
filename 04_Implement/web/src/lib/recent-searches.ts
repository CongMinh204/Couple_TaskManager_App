import { useMemo, useSyncExternalStore } from "react";

/** Recent keywords, stored on this device only (BR-35, SC-03 field 4). */
const KEY = "cuppo-recent-searches";
const MAX = 8;
const listeners = new Set<() => void>();

function raw(): string {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(text: string): string[] {
  try {
    const v = JSON.parse(text);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function write(list: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    // Storage full or blocked: recent searches are a convenience only.
  }
  listeners.forEach((l) => l());
}

export function addRecent(keyword: string) {
  const k = keyword.trim();
  if (k) write([k, ...parse(raw()).filter((x) => x.toLowerCase() !== k.toLowerCase())]);
}

export function removeRecent(keyword: string) {
  write(parse(raw()).filter((x) => x !== keyword));
}

/** The list, read after hydration so the server and the first client render agree. */
export function useRecentSearches(): string[] {
  const text = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    raw,
    () => "[]",
  );
  return useMemo(() => parse(text), [text]);
}
