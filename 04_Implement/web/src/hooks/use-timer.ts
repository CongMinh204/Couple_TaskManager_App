"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { applyCommand, timeLeft, type TimerCommand } from "@/lib/timer";
import type { FocusHistoryDto, HistoryPeriod, HistoryTaskDto, TimerSessionDto, TimerStateDto } from "@/server/dtos/timer";
import * as timer from "@/services/timer";
import { useSession } from "./use-account";
import { statKeys } from "./use-statistics";
import { taskKeys } from "./use-tasks";

/** Without a date: the latest day, week or month with a focus session. */
type HistoryQuery = { ownerId?: string; period: HistoryPeriod; date?: string };

export const timerKeys = {
  all: ["timer"] as const,
  state: ["timer", "state"] as const,
  partner: ["timer", "partner"] as const,
  look: ["timer", "look"] as const,
  histories: ["timer", "history"] as const,
  history: (q: HistoryQuery) => ["timer", "history", q.ownerId ?? "me", q.period, q.date ?? "latest"] as const,
};

/** `skew` is the server's clock minus this device's, in ms. */
export type TimerState = TimerStateDto & { skew: number };

export const withSkew = <T extends { now: string }>(state: T) => ({ ...state, skew: Date.parse(state.now) - Date.now() });

const stateQuery = { queryKey: timerKeys.state, queryFn: () => timer.getTimerState().then(withSkew) };

/** The user's own timer. Read again when the app comes back to the front: another device may have changed it. */
export function useTimerState() {
  const session = useSession();
  return useQuery({ ...stateQuery, enabled: session.isSuccess });
}

/** The session of a task while it runs or is paused. */
export type TaskSession = { session: TimerSessionDto; skew: number };

/** What the timer means for one task on any screen. `SessionEnd`, which is on all of them, asks the server. */
export function useTaskTimer(taskId: string) {
  const { data, isPending } = useQuery({ ...stateQuery, enabled: false });
  const session = data?.session ?? null;
  const running: TaskSession | null = data && session?.task?.id === taskId ? { session, skew: data.skew } : null;
  return { running, canStart: !session, isPending };
}

/** What the server has just said of the timer, in place of `before`. */
export function takeState(client: QueryClient, state: TimerState, before: TimerState | undefined) {
  client.setQueryData(timerKeys.state, state);
  // In a session of both, the partner's is another one now too.
  if (state.stamp !== before?.stamp) {
    // Who has left it is in none, and is not shown in it until that is read.
    if (before?.together && state.news?.what === "left") {
      client.setQueryData(timerKeys.partner, (known: object | undefined) => known && { ...known, session: null });
    }
    void client.invalidateQueries({ queryKey: timerKeys.partner });
  }
  if (state.recent[0]?.id === before?.recent[0]?.id) return;
  // A session was completed: it is in the history and the statistics, and its time on the task.
  for (const queryKey of [timerKeys.histories, taskKeys.all, statKeys.all]) void client.invalidateQueries({ queryKey });
}

/** One after the other, in the order of the taps. */
export const TIMER_SCOPE = { id: "timer" };

/** UC-21, UC-22: start, pause, resume, stop and complete. Shown at once and taken back on error. */
export function useTimerCommand() {
  const client = useQueryClient();
  return useMutation({
    scope: TIMER_SCOPE,
    mutationFn: (command: TimerCommand) => {
      if (command.action !== "start") return timer.changeSession(command.id, command.action).then(withSkew);
      const { type, minutes, task } = command;
      return timer.startSession({ type, minutes, taskId: task?.id ?? null }).then(withSkew);
    },
    onMutate: async (command) => {
      await client.cancelQueries({ queryKey: timerKeys.state });
      const before = client.getQueryData<TimerState>(timerKeys.state);
      if (before) client.setQueryData(timerKeys.state, applyCommand(before, command, Date.now() + before.skew));
      return { before };
    },
    onError: (_error, command, context) => {
      // An ended session stays ended: the server saves it with the next request, or its own job does.
      if (command.action !== "complete") client.setQueryData(timerKeys.state, context?.before);
    },
    onSuccess: (state, _command, { before }) => takeState(client, state, before),
  });
}

/** How often to look whether the partner has started, paused or ended a session. */
const LOOK_MS = 30_000;

/** Time for the server to save a session that has just ended. */
const SAVED_MS = 2000;

/** The focus session that the partner is in, while this screen is in front, and what is left of it. */
export function usePartnerSession(partnerId: string | undefined) {
  const client = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: timerKeys.partner,
    queryFn: () => timer.getPartnerTimer().then(withSkew),
    enabled: !!partnerId,
    refetchInterval: LOOK_MS,
  });
  const asked = data?.session ?? null;
  const left = useTimeLeft({ session: asked, skew: data?.skew });
  // Their own app may not have said yet that it is over.
  const session = left > 0 ? asked : null;

  // Then it is part of their history.
  const running = session?.id;
  const before = useRef<string>(undefined);
  useEffect(() => {
    const ended = before.current && before.current !== running;
    before.current = running;
    if (!ended) return;
    const id = setTimeout(() => {
      void client.invalidateQueries({ queryKey: timerKeys.partner });
      void client.invalidateQueries({ queryKey: timerKeys.histories });
    }, SAVED_MS);
    return () => clearTimeout(id);
  }, [client, running]);
  return { session, left, isKnown: !!data, isError };
}

/** UC-24. */
export function useFocusHistory(q: HistoryQuery) {
  const session = useSession();
  return useQuery({
    queryKey: timerKeys.history(q),
    queryFn: () => timer.getFocusHistory(q),
    enabled: session.isSuccess,
  });
}

/** UC-25: the time of a saved session goes to another task or to none. Shown at once and taken back on error. */
export function useMoveSession() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, task }: { id: string; task: HistoryTaskDto | null }) => timer.moveSession(id, task?.id ?? null),
    onMutate: async ({ id, task }) => {
      await client.cancelQueries({ queryKey: timerKeys.histories });
      const before = client.getQueriesData<FocusHistoryDto>({ queryKey: timerKeys.histories });
      client.setQueriesData<FocusHistoryDto>(
        { queryKey: timerKeys.histories },
        (old) => old && { ...old, sessions: old.sessions.map((s) => (s.id === id ? { ...s, task } : s)) },
      );
      return { before };
    },
    onError: (_error, _move, context) => context?.before.forEach(([key, data]) => client.setQueryData(key, data)),
    // The time is also on the tasks.
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: timerKeys.all }),
        client.invalidateQueries({ queryKey: taskKeys.all }),
      ]),
  });
}

const STEP = 250;
const tick = (onChange: () => void) => {
  const id = setInterval(onChange, STEP);
  return () => clearInterval(id);
};
const never = () => () => {};

/** This device's clock in quarter seconds, while `active`. */
export function useNow(active: boolean): number {
  return useSyncExternalStore(
    active ? tick : never,
    () => (active ? Math.floor(Date.now() / STEP) * STEP : 0),
    () => 0,
  );
}

type Counted = Pick<TimerSessionDto, "minutes" | "endsAt" | "pausedAt">;

/** Milliseconds left of a session, counted on this device. None are left without one. */
export function useTimeLeft({ session, skew = 0 }: { session: Counted | null; skew?: number }): number {
  const now = useNow(!!session && !session.pausedAt) + skew;
  return session ? Math.min(session.minutes * 60_000, timeLeft(session, now)) : 0;
}
