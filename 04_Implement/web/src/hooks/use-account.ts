"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SettingsDto } from "@/server/dtos/session";
import { getSession, getSettings, saveAvatar, signOut, updateSettings } from "@/services/account";
import { ApiClientError } from "@/services/api-client";
import type { UpdateSettingsRequest } from "@/shared/settings-schema";
import { turnOff } from "@/lib/device";
import { forgetKept } from "@/lib/kept-answers";
import { applyPalette, forgetPalette } from "@/lib/palette-storage";

export const accountKeys = {
  session: ["session"] as const,
  settings: ["settings"] as const,
};
export const pairingKey = ["pairing"] as const;

export function useSession() {
  return useQuery({ queryKey: accountKeys.session, queryFn: getSession, staleTime: 5 * 60_000 });
}

/** The server cannot even say who is signed in, so no screen has anything to show. It stays so while it is asked again. */
export function useServerTrouble() {
  const { data, error, isFetching, refetch } = useSession();
  const [wasDown, setWasDown] = useState(false);
  const isDown = !data && (error ? error instanceof ApiClientError && error.error.status >= 500 : wasDown);
  if (isDown !== wasDown) setWasDown(isDown);
  return { isDown, isAsking: isFetching, askAgain: () => void refetch() };
}

/** Waits for the session, which finishes creating the profile if the callback could not (BR-02). */
export function useSettings() {
  const session = useSession();
  return useQuery({
    queryKey: accountKeys.settings,
    queryFn: getSettings,
    staleTime: 5 * 60_000,
    enabled: session.isSuccess,
  });
}

/** Optimistic settings update: the palette changes at once (UC-35), rolled back on error. */
export function useUpdateSettings() {
  const client = useQueryClient();
  /** An answer does not know about the changes that are still on their way. */
  const isLast = () => client.isMutating({ mutationKey: accountKeys.settings }) === 1;
  return useMutation({
    mutationKey: accountKeys.settings,
    // One after the other, so that the last change also is the last one saved.
    scope: { id: "settings" },
    mutationFn: (patch: UpdateSettingsRequest) => updateSettings(patch),
    onMutate: async (patch) => {
      await client.cancelQueries({ queryKey: accountKeys.settings });
      const previous = client.getQueryData<SettingsDto>(accountKeys.settings);
      if (previous) {
        const { timeZone, ...rest } = patch;
        client.setQueryData<SettingsDto>(accountKeys.settings, {
          ...previous,
          settings: { ...previous.settings, ...rest },
          timeZone: timeZone ?? previous.timeZone,
        });
      }
      if (patch.palette) applyPalette(patch.palette);
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) {
        client.setQueryData(accountKeys.settings, context.previous);
        applyPalette(context.previous.settings.palette);
      }
    },
    onSuccess: async (data, patch) => {
      if (isLast()) client.setQueryData(accountKeys.settings, data);
      // The time zone and the name of the partner are also in these.
      if (patch.timeZone || patch.partnerNickname !== undefined) await refreshPeople(client);
    },
  });
}

const refreshPeople = (client: ReturnType<typeof useQueryClient>) =>
  Promise.all([
    client.invalidateQueries({ queryKey: accountKeys.session }),
    client.invalidateQueries({ queryKey: pairingKey }),
  ]);

/** The user's new picture, already cropped. It is on every screen once this is done. */
export function useSaveAvatar() {
  const client = useQueryClient();
  return useMutation({ mutationFn: saveAvatar, onSuccess: () => refreshPeople(client) });
}

/** UC-02: nothing of the user stays on the device, and it gets no reminders any more. */
export function useSignOut() {
  const router = useRouter();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await turnOff().catch(() => undefined);
      await signOut();
    },
    onSettled: () => {
      client.clear();
      forgetPalette();
      void forgetKept();
      router.replace("/login");
    },
  });
}
