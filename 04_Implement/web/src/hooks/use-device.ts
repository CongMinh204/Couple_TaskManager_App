"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Texts } from "@/i18n/vi";
import { isOffline } from "@/lib/connection";
import { deviceState, turnOff, turnOn, type DeviceState } from "@/lib/device";
import type { SettingsDto } from "@/server/dtos/session";
import { accountKeys } from "./use-account";

const deviceKey = ["device"] as const;

/**
 * Whether this device gets reminders (UC-18). Looked at again when the app comes back to the front: the person may have
 * been in the settings of the phone.
 */
export const useDeviceState = () =>
  useQuery({
    queryKey: deviceKey,
    queryFn: deviceState,
    refetchOnWindowFocus: "always",
  }).data;

/** What to say when it did not work. */
export const deviceProblem = (t: Texts) => (navigator.onLine && !isOffline() ? t.messages.MSG16 : t.messages.MSG04);

interface Change {
  on: boolean;
  work: Promise<DeviceState>;
}

/** Turns the reminders on this device on and off. */
export function useDevice() {
  const client = useQueryClient();
  const state = useDeviceState();
  const { mutate, variables, isPending, isError } = useMutation({
    mutationFn: ({ work }: Change) => work,
    onSuccess: (now) => {
      client.setQueryData(deviceKey, now);
      const isReminded = now === "on";
      client.setQueryData<SettingsDto>(accountKeys.settings, (data) => data && { ...data, isReminded });
      // Another device may still be on.
      if (!isReminded) void client.invalidateQueries({ queryKey: accountKeys.settings });
    },
    onError: () => client.invalidateQueries({ queryKey: deviceKey }),
  });
  return {
    state,
    /** What it is being changed to: the first time in a browser that takes some seconds. */
    changingTo: isPending ? variables.on : undefined,
    hasFailed: isError,
    /** Call it in the press itself, an iPhone asks for nothing any later. */
    change: (on: boolean, onError?: () => void) => mutate({ on, work: on ? turnOn() : turnOff() }, { onError }),
  };
}
