"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { addDays, monthWeeks } from "@/lib/calendar";
import { KEEP_PAGES } from "@/lib/kept-pages";
import { localDate } from "@/lib/task-groups";
import { useSession, useSettings } from "./use-account";
import { habitsQuery } from "./use-habits";
import { statisticsQuery } from "./use-statistics";
import { calendarQuery, groupsQuery } from "./use-tasks";

/** How long the screen in front has the connection for itself. */
const CALM_MS = 4000;

/**
 * Without a connection each tab has something to show, also one that was not opened (UC-38; README, O3 and O4): the
 * service worker gets the pages, and the app reads what the tabs begin with.
 */
export function useKeptTabs(offline: boolean) {
  const client = useQueryClient();
  const timeZone = useSession().data?.timeZone;
  const weekStart = useSettings().data?.settings.weekStart;

  useEffect(() => {
    const { serviceWorker } = navigator;
    const ask = () => serviceWorker?.controller?.postMessage({ type: KEEP_PAGES });
    // At once when the connection is back.
    if (offline) return ask;
    const timer = setTimeout(ask, CALM_MS);
    // A new version of the app has pages of its own.
    serviceWorker?.addEventListener("controllerchange", ask);
    return () => {
      clearTimeout(timer);
      serviceWorker?.removeEventListener("controllerchange", ask);
    };
  }, [offline]);

  useEffect(() => {
    if (offline || !timeZone || !weekStart) return;
    const timer = setTimeout(() => {
      const today = localDate(new Date(), timeZone);
      const month = monthWeeks(today, weekStart);
      const isPhone = !window.matchMedia("(min-width: 880px)").matches;
      // Computers begin with the month, phones with 3 days: those of the next weeks too.
      const [from, to] = isPhone ? [addDays(today, -7), addDays(today, 30)] : [month[0], month[month.length - 1]];
      const unlessThere = { staleTime: Infinity };
      void client.prefetchQuery({ ...groupsQuery({}), ...unlessThere });
      void client.prefetchQuery({ ...calendarQuery({ from, to }), ...unlessThere });
      void client.prefetchQuery({ ...habitsQuery(), ...unlessThere });
      void client.prefetchQuery({ ...statisticsQuery({ period: "7d" }), ...unlessThere });
    }, CALM_MS);
    return () => clearTimeout(timer);
  }, [client, offline, timeZone, weekStart]);
}
