"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { applyCommand, type TimerCommand } from "@/lib/timer";
import type { HistoryPeriod, TimerStateDto } from "@/server/dtos/timer";
import * as timer from "@/services/timer";
import { useSession } from "./use-account";
import { taskKeys } from "./use-tasks";

type HistoryQuery = { ownerId?: string; period: HistoryPeriod; date: string };

export const timerKeys = {
  all: ["timer"] as const,
  state: ["timer", "state"] as const,
  history: (q: HistoryQuery) => ["timer", "history", q.ownerId ?? "me", q.period, q.date] as const,
};

/** `skew` is the server's clock minus this device's, in ms. */
export type TimerState = TimerStateDto & { skew: number };

const withSkew = (state: TimerStateDto): TimerState => ({ ...state, skew: Date.parse(state.now) - Date.now() });

/** The user's own timer. Read again when the app comes back to the front: another device may have changed it. */
export function useTimerState() {
  const session = useSession();
  return useQuery({
    queryKey: timerKeys.state,
    queryFn: () => timer.getTimerState().then(withSkew),
    enabled: session.isSuccess,
  });
}

/** UC-21, UC-22: start, pause, resume, stop and complete. Shown at once and taken back on error. */
export function useTimerCommand() {
  const client = useQueryClient();
  return useMutation({
    scope: { id: "timer" },
    // Offline this fails right away (MSG04) instead of waiting for the connection.
    networkMode: "always",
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
    onSuccess: (state, _command, { before }) => {
      client.setQueryData(timerKeys.state, state);
      if (state.recent[0]?.id === before?.recent[0]?.id) return;
      // A session was completed: it is in the history, and its time on the task.
      void client.invalidateQueries({ queryKey: ["timer", "history"] });
      void client.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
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
