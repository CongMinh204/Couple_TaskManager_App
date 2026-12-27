"use client";

import { notifyManager, useQueryClient, type Query } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { clock } from "@/components/tasks/task-format";
import { Fold } from "@/components/ui/fold";
import { Icon } from "@/components/ui/icons";
import { Toast } from "@/components/ui/toast";
import { useSession } from "@/hooks/use-account";
import { useKeptTabs } from "@/hooks/use-kept-tabs";
import { useOffline } from "@/hooks/use-offline";
import { useTexts } from "@/i18n/use-texts";
import { isRefused, onRefusal } from "@/lib/refusal";
import { localDate } from "@/lib/task-groups";

/** What a screen is about. The rest, such as who is signed in, is on all of them and hardly ever changes. */
const isContent = ({ queryKey: [kind, part] }: Query) =>
  kind === "tasks" || kind === "habits" || kind === "stats" || (kind === "timer" && part === "history");
const isTimer = ({ queryKey: [kind] }: Query) => kind === "timer";

/** When the oldest answer on the screen came from the server, in ms. 0: nothing on it is known; undefined: not yet. */
export function shownSince(queries: Query[]): number | undefined {
  const seen = queries.filter((query) => query.isActive());
  const about = seen.filter(seen.some(isContent) ? isContent : isTimer).map((query) => query.state);
  const times = about.filter((state) => state.data !== undefined).map((state) => state.dataUpdatedAt);
  if (times.length) return Math.min(...times);
  return about.some((state) => state.fetchStatus === "fetching") ? undefined : 0;
}

const never = () => () => {};

/** The words of the line: how old what is on the screen is. None while that is being looked for. */
function useWords(offline: boolean): string | undefined {
  const t = useTexts();
  const timeZone = useSession().data?.timeZone;
  const cache = useQueryClient().getQueryCache();
  const watch = useCallback((onChange: () => void) => cache.subscribe(notifyManager.batchCalls(onChange)), [cache]);
  const since = useSyncExternalStore(offline ? watch : never, () => (offline ? shownSince(cache.getAll()) : 0), () => 0);
  if (since === undefined) return undefined;
  if (!since || !timeZone) return t.messages.MSG05();
  const day = localDate(new Date(since), timeZone);
  const isToday = day === localDate(new Date(), timeZone);
  return t.messages.MSG05(clock(new Date(since).toISOString(), timeZone), isToday ? undefined : t.dates.dayMonth(day));
}

/** Over every screen while there is no connection: what is shown is from before (UC-38, boards "Offline"). */
export function OfflineLine() {
  const t = useTexts();
  const offline = useOffline();
  useKeptTabs(offline);
  const words = useWords(offline);
  // The last ones stay while it closes, and until there are others.
  const [said, setSaid] = useState(words);
  if (offline && words && said !== words) setSaid(words);
  const line = useRef<HTMLDivElement>(null);

  // For the styles: what is dimmed, and how much room is left under it, also while it opens and closes.
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-offline", offline);
  }, [offline]);
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    const observer = new ResizeObserver(() => {
      style.setProperty("--banner", `${line.current?.getBoundingClientRect().height ?? 0}px`);
    });
    observer.observe(line.current!);
    return () => {
      observer.disconnect();
      style.removeProperty("--banner");
      document.documentElement.removeAttribute("data-offline");
    };
  }, []);

  return (
    // Over the sidebar, and under what opens over a screen.
    <div ref={line} role="status" className="sticky top-0 z-25 flex flex-none flex-col gap-0">
      <Fold open={offline}>
        <p className="flex items-center justify-center gap-2 bg-ink px-3.5 pt-[max(8px,env(safe-area-inset-top,0px))] pb-2 text-[13px] font-medium text-on-ink">
          <Icon name="offline" size={15} />
          {said ?? t.messages.MSG05()}
        </p>
      </Fold>
    </div>
  );
}

/**
 * What changes something is marked with `data-changes`, itself or what it is in; "add" is also dimmed. Without a
 * connection a press on it does nothing but say why (MSG21).
 */
export function OfflineGuard() {
  const t = useTexts();
  const [refused, setRefused] = useState<{ at: number; over: Element | null }>();
  useEffect(() => onRefusal((from) => setRefused({ at: performance.now(), over: from.closest("dialog") })), []);
  useEffect(() => {
    const guard = (e: MouseEvent) => {
      const pressed = (e.target as Element).closest?.("a, button, input, label, select");
      if (!pressed?.closest("[data-changes]") || !isRefused(pressed)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    // Before anything else hears of it.
    window.addEventListener("click", guard, true);
    return () => window.removeEventListener("click", guard, true);
  }, []);
  if (!refused) return null;
  const toast = (
    <Toast key={refused.at} onDone={() => setRefused(undefined)}>
      {t.messages.MSG21}
    </Toast>
  );
  // A window lies over the page and everything on it.
  return refused.over ? createPortal(toast, refused.over) : toast;
}
