"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PairingDto } from "@/server/dtos/session";
import { createInvite, getPairing, joinPair, unpair } from "@/services/pairing";
import { accountKeys } from "./use-account";

export const pairingKey = ["pairing"] as const;

export function usePairing() {
  return useQuery({ queryKey: pairingKey, queryFn: getPairing });
}

export function useCreateInvite() {
  const client = useQueryClient();
  return useMutation({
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
    mutationFn: fn,
    onSuccess: (pairing) => {
      client.setQueryData(pairingKey, pairing);
      // Drop everything cached about the other person, then reload the session.
      client.resetQueries({ predicate: (q) => ["partner", "tasks", "labels"].includes(q.queryKey[0] as string) });
      client.invalidateQueries({ queryKey: accountKeys.session });
    },
  });
}

export const useJoinPair = () => usePairChange((code: string) => joinPair(code));
export const useUnpair = () => usePairChange(() => unpair());
