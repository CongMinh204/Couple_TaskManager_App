"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { withChecks, withLog } from "@/lib/habits";
import type { HabitDetailDto, HabitListDto } from "@/server/dtos/habit";
import * as habits from "@/services/habits";
import type { CheckInRequest, HabitRequest } from "@/shared/habit-schema";

export const habitKeys = {
  all: ["habits"] as const,
  lists: ["habits", "list"] as const,
  list: (ownerId?: string) => ["habits", "list", ownerId ?? "me"] as const,
  details: (id: string) => ["habits", "detail", id] as const,
  detail: (id: string, month?: string) => ["habits", "detail", id, month ?? "now"] as const,
};

/** UC-26: the habits of the person being viewed. */
export function useHabits(ownerId?: string) {
  return useQuery({ queryKey: habitKeys.list(ownerId), queryFn: () => habits.getHabits(ownerId) });
}

/** UC-29. Another month opens on the current numbers while its days load. */
export function useHabit(id: string, month?: string) {
  return useQuery({
    queryKey: habitKeys.detail(id, month),
    queryFn: () => habits.getHabit(id, month),
    placeholderData: (previous) => (previous?.habit.id === id ? previous : undefined),
  });
}

type CheckIn = CheckInRequest & { id: string };
const CHECK_IN = ["habits", "check-in"];

/** UC-28, UC-30: shown at once and taken back on error. Quick taps are sent one after the other. */
export function useCheckIn() {
  const client = useQueryClient();
  const add = ({ id, date, delta }: CheckIn) => {
    client.setQueriesData<HabitListDto>(
      { queryKey: habitKeys.lists },
      (list) =>
        list && {
          ...list,
          habits: list.habits.map((h) => (h.id === id && date === list.today ? withChecks(h, delta, date) : h)),
        },
    );
    client.setQueriesData<HabitDetailDto>(
      { queryKey: habitKeys.details(id) },
      (detail) =>
        detail && {
          ...detail,
          habit: date === detail.today ? withChecks(detail.habit, delta, date) : detail.habit,
          monthLogs: withLog(detail.monthLogs, date, delta),
        },
    );
  };

  return useMutation({
    mutationKey: CHECK_IN,
    scope: { id: "habit-check-ins" },
    // Offline this fails right away (MSG21) instead of waiting for the connection.
    networkMode: "always",
    mutationFn: ({ id, date, delta }: CheckIn) => habits.checkInHabit(id, { date, delta }),
    onMutate: async (checkIn) => {
      await client.cancelQueries({ queryKey: habitKeys.all });
      add(checkIn);
    },
    onError: (_error, checkIn) => add({ ...checkIn, delta: -checkIn.delta }),
    onSettled: () => {
      // Earlier, the answer would take back the taps that are still waiting.
      if (client.isMutating({ mutationKey: CHECK_IN }) === 1) return client.invalidateQueries({ queryKey: habitKeys.all });
    },
  });
}

/** UC-27: adds a habit, or changes the one with this id. */
export function useSaveHabit(id?: string) {
  const client = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: (body: HabitRequest) => (id ? habits.updateHabit(id, body) : habits.createHabit(body)),
    onSuccess: () => client.invalidateQueries({ queryKey: habitKeys.all }),
  });
}

/** UC-31. */
export function useArchiveHabit() {
  const client = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) => habits.archiveHabit(id, archived),
    onSuccess: () => client.invalidateQueries({ queryKey: habitKeys.all }),
  });
}

/** UC-32. */
export function useDeleteHabit() {
  const client = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: (id: string) => habits.deleteHabit(id),
    onSuccess: (_result, id) => {
      // Habit Details itself is still on the screen, and would load the habit again.
      client.removeQueries({ queryKey: habitKeys.details(id), type: "inactive" });
      return client.invalidateQueries({ queryKey: habitKeys.lists });
    },
  });
}
