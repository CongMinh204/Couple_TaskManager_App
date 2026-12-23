"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PairingDto } from "@/server/dtos/session";
import { createInvite, getPairing, joinPair, unpair } from "@/services/pairing";
import { accountKeys, pairingKey } from "./use-account";

export function usePairing() {
  return useQuery({ queryKey: pairingKey, queryFn: getPairing });
}

export function useCreateInvite() {
  const client = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: createInvite,
    onSuccess: (invite) =>
      client.setQueryData<PairingDto>(pairingKey, (old) =>
        old ? { ...old, invite } : { paired: false, partner: null, pairedAt: null, invite },
      ),
  });
}

/** After pairing or unpairing every partner-dependent query is stale (BR-41, BR-42). */
function usePairChange<T>(fn: (arg: T) => Promise<PairingDto>) {
  const client = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: fn,
    onSuccess: async (pairing) => {
      client.setQueryData(pairingKey, pairing);
      // The nickname belongs to one partner only.
      void client.invalidateQueries({ queryKey: accountKeys.settings });
      // PartnerCacheGuard clears what is cached about the other person when the partner changes.
      await client.invalidateQueries({ queryKey: accountKeys.session });
    },
  });
}

export const useJoinPair = () => usePairChange((code: string) => joinPair(code));
export const useUnpair = () => usePairChange(() => unpair());
