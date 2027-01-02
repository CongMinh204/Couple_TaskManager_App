"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { PUSHED } from "@/constants/app";
import { musicNotHere } from "@/lib/focus-music";
import { lookPause } from "@/lib/together";
import type { PartnerDto, SessionUserDto } from "@/server/dtos/session";
import type { TimerSessionDto, TogetherAction } from "@/server/dtos/timer";
import * as timer from "@/services/timer";
import type { TogetherRequest } from "@/shared/timer-schema";
import { useSession } from "./use-account";
import { useOffline } from "./use-offline";
import { TIMER_SCOPE, takeState, timerKeys, useNow, useTimerState, withSkew, type TimerState } from "./use-timer";
import { setViewing } from "./use-viewing";

export type Couple = SessionUserDto & { partner: PartnerDto };
/** The user, once they have a partner. */
export function useCouple(): Couple | null {
  const me = useSession().data;
  return me?.partner ? (me as Couple) : null;
}

/** Invites, answers, leaves and goes on (README, J1 to J7). */
export function useTogetherCommand() {
  const client = useQueryClient();
  return useMutation({
    scope: TIMER_SCOPE,
    mutationFn: ({ action, ...body }: { action: TogetherAction } & TogetherRequest) => timer.together(action, body).then(withSkew),
    onSuccess: (state) => takeState(client, state, client.getQueryData<TimerState>(timerKeys.state)),
  });
}

/** Asks what the partner has done. What the user does meanwhile is newer than the answer, and brings one of its own. */
export async function look(client: QueryClient): Promise<null> {
  const before = client.getQueryData<TimerState>(timerKeys.state);
  const { state } = await timer.lookAtTimer(before?.stamp ?? undefined);
  const isChanging = client.isMutating({ predicate: ({ options }) => options.scope?.id === TIMER_SCOPE.id }) > 0;
  if (state && !isChanging && client.getQueryData(timerKeys.state) === before) takeState(client, withSkew(state), before);
  return null;
}

/** Keeps the app in step with the partner's, on every screen. */
export function useTogetherWatch() {
  const client = useQueryClient();
  const hasPartner = !!useCouple();
  const isOffline = useOffline();
  const state = useTimerState().data;
  const { refetch } = useQuery({
    queryKey: timerKeys.look,
    queryFn: () => look(client),
    enabled: hasPartner && !isOffline && !!state,
    refetchInterval: () => (state ? lookPause(state, Date.now() + state.skew, document.hidden) : false),
    // Without a session of both nobody waits for anything while the app is not seen.
    refetchIntervalInBackground: !!state?.together,
    refetchOnWindowFocus: "always",
    retry: false,
    persister: undefined,
  });

  // A notification has come: the partner has just done something.
  useEffect(() => {
    if (!hasPartner || !("serviceWorker" in navigator)) return;
    const hear = ({ data }: MessageEvent) => {
      if (data?.type === PUSHED) void refetch();
    };
    navigator.serviceWorker.addEventListener("message", hear);
    return () => navigator.serviceWorker.removeEventListener("message", hear);
  }, [hasPartner, refetch]);

  // Who invites, or may go on, has the music of what follows here. Nothing follows once the partner has said no.
  const waits = state?.together?.state === "asking" || state?.together?.state === "over";
  const isRunning = !!state?.session;
  const waited = useRef(false);
  useEffect(() => {
    if (waited.current && !waits && !isRunning) musicNotHere();
    waited.current = waits;
  }, [waits, isRunning]);
}

/** The 3, 2, 1 before a session of both begins; 0 otherwise. */
export function useCountIn(session: TimerSessionDto | null, skew: number): number {
  const startsAt = session ? Date.parse(session.startedAt) : 0;
  const now = useNow(!!session) + skew;
  const left = startsAt - now;
  return session && left > 0 ? Math.min(3, Math.ceil(left / 1000)) : 0;
}

/** To the user's own timer, from any screen. */
export function useOwnTimer() {
  const router = useRouter();
  return () => {
    setViewing("me");
    router.push("/timer");
  };
}
