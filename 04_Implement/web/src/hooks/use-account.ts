"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SettingsDto } from "@/server/dtos/session";
import { getSession, getSettings, updateSettings } from "@/services/account";
import type { UpdateSettingsRequest } from "@/shared/settings-schema";
import { applyPalette } from "@/lib/palette-storage";

export const accountKeys = {
  session: ["session"] as const,
  settings: ["settings"] as const,
};

export function useSession() {
  return useQuery({ queryKey: accountKeys.session, queryFn: getSession, staleTime: 5 * 60_000 });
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
  return useMutation({
    mutationFn: (patch: UpdateSettingsRequest) => updateSettings(patch),
    onMutate: async (patch) => {
      await client.cancelQueries({ queryKey: accountKeys.settings });
      const previous = client.getQueryData<SettingsDto>(accountKeys.settings);
      if (previous) {
        const { timeZone, ...rest } = patch;
        client.setQueryData<SettingsDto>(accountKeys.settings, {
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
    onSuccess: (data) => {
      client.setQueryData(accountKeys.settings, data);
      if (data.timeZone) client.invalidateQueries({ queryKey: accountKeys.session });
    },
  });
}
