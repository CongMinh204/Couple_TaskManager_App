"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icons";
import { useSession, useSettings } from "@/hooks/use-account";
import { useMusicWithSession } from "@/hooks/use-focus-music";
import { useParty } from "@/hooks/use-palette";
import { timerKeys, useTimerCommand, useTimerState, type TimerState } from "@/hooks/use-timer";
import { useCouple, useTogetherCommand } from "@/hooks/use-together";
import { useTexts } from "@/i18n/use-texts";
import { playEndSound, unlockEndSound } from "@/lib/end-sound";
import { musicFor, musicGoesOn, musicHere, musicNotHere } from "@/lib/focus-music";
import { onEveryTap } from "@/lib/taps";
import { localDate } from "@/lib/task-groups";
import { focusDone, isFocus, nextType, startedOn, taskToContinue, timeLeft } from "@/lib/timer";
import type { TimerSessionDto } from "@/server/dtos/timer";
import { usualMinutes } from "./timer-format";
import { Pair } from "./together";

const MINUTE = 60_000;

type Next = ReturnType<typeof nextType>;

/**
 * UC-22 while the app is open, on every screen: plays the music of the session, saves the session at its end,
 * then vibrates, rings the bell and proposes the next session (SC-07 "Hết giờ"), or starts it when Settings say so.
 * After a session of both it is proposed to both, and begins for both (README, J5).
 */
export function SessionEnd() {
  const t = useTexts();
  useMusicWithSession();
  const client = useQueryClient();
  const timeZone = useSession().data?.timeZone;
  const settings = useSettings().data?.settings;
  const state = useTimerState().data;
  const complete = useTimerCommand();
  const startNext = useTimerCommand();
  const both = useTogetherCommand();
  const party = useParty();
  const me = useCouple();
  /** `of`: the session of both that it follows. */
  const [offer, setOffer] = useState<{ type: Next; of?: string }>();
  /** The session of both after which the user wants no more. */
  const [left, setLeft] = useState<string>();
  const told = useRef<string>(undefined);
  const before = useRef<TimerSessionDto>(undefined);

  const session = state?.session;
  const skew = state?.skew ?? 0;
  const ready = !!timeZone && !!settings;
  /** What both can go on with, until one of them leaves. Then the other can still go on alone. */
  const over = state?.together?.state === "over" && state.together.id !== left ? state.together : null;
  if (session) {
    if (offer) setOffer(undefined);
  } else if (over && offer?.of !== over.id) setOffer({ type: over.next.type, of: over.id });

  const songsFor = (type: Next) => (isFocus(type) && settings?.focusMusic ? settings.skippedSongs : null);
  const start = (type: Next) => {
    const now = client.getQueryData<TimerState>(timerKeys.state);
    if (!settings || !now) return;
    const task = isFocus(type) ? taskToContinue(now.recent) : null;
    startNext.mutate(
      { action: "start", type, minutes: usualMinutes(settings)[type], task },
      { onSuccess: () => setOffer(undefined), onError: musicNotHere },
    );
  };
  const startByTap = (type: Next) => {
    musicHere(null, songsFor(type));
    if (over) both.mutate({ action: "next" }, { onSuccess: (now) => now.session || musicNotHere(), onError: musicNotHere });
    else start(type);
  };
  const later = () => {
    setOffer(undefined);
    musicNotHere();
    if (!over) return;
    setLeft(over.id);
    both.mutate({ action: "leave" });
  };

  /** Once for each session that has ended while the app was open. */
  const tell = useEffectEvent((ended: TimerSessionDto, now: TimerState) => {
    if (!timeZone || !settings || told.current === ended.id) return;
    told.current = ended.id;
    const late = Date.now() + now.skew - Date.parse(ended.endsAt);
    if (late > 60 * MINUTE) return; // Found long after: it is in the history.

    // The partner may have begun the next one while this phone was locked: then it is not the moment any more.
    if (!now.session || late < MINUTE) {
      navigator.vibrate?.([300, 150, 300]);
      playEndSound(settings.endBell);
      if (isFocus(ended.type)) party?.();
    }
    if (now.session || now.together?.state === "over") {
      // Whoever of the two begins what follows, its music is here too.
      musicGoesOn(ended.id);
      if (now.session) musicFor(now.session.id);
      return;
    }
    const today = startedOn(now.recent, localDate(new Date(Date.now() + now.skew), timeZone), timeZone);
    const type = nextType(ended.type, focusDone(today));
    if (settings.autoStartNext && late < MINUTE) {
      musicGoesOn(ended.id);
      start(type);
    } else setOffer({ type });
  });

  const finish = useEffectEvent(async (ended: TimerSessionDto) => {
    // Offline the end is still told; the server saves the session with the next request.
    await complete.mutateAsync({ action: "complete", id: ended.id }).catch(() => null);
    const now = client.getQueryData<TimerState>(timerKeys.state);
    // Another device may have stopped, paused or deleted it, or already started the next one.
    if (!now || now.session || !now.recent.some((s) => s.id === ended.id)) return;
    tell(ended, now);
  });

  useEffect(() => {
    if (!ready || !session || session.pausedAt) return;
    const id = setTimeout(() => void finish(session), timeLeft(session, Date.now() + skew));
    // The page may have been loaded again since the tap on "Bắt đầu".
    const stopUnlocking = onEveryTap(() => void unlockEndSound());
    return () => {
      clearTimeout(id);
      stopUnlocking();
    };
  }, [ready, session, skew]);

  // The app of the partner was faster, and has ended the session of both.
  useEffect(() => {
    const ended = before.current;
    before.current = session ?? undefined;
    if (!ready || !ended || ended.id === session?.id) return;
    const isShared = state?.together?.state === "over" || (state?.together?.state === "joined" && !!session);
    if (isShared && state.recent.some((s) => s.id === ended.id)) tell(ended, state);
  }, [ready, session, state]);

  const words = t.timer.together;
  const go = over ? over.next : offer && settings ? { type: offer.type, minutes: usualMinutes(settings)[offer.type] } : null;
  const said = !go
    ? null
    : over
      ? isFocus(over.type)
        ? words.over(t.time.long(over.shared))
        : words.restOver
      : offer?.of && me
        ? words.news.left(me.partner.displayName)
        : t.timer.next[go.type].said;
  return (
    <ConfirmDialog
      open={!!offer && !session}
      onClose={() => offer && later()}
      place="mx-auto mt-[calc(50dvh-122px)] mb-auto w-[calc(100%-48px)] max-w-95 min-[880px]:mt-[calc(50dvh-190px)]"
      content="gap-3 px-6 pt-6 pb-4"
    >
      {offer && go && (
        <>
          {over && me && <Pair me={me} />}
          <h3 className="text-lg font-medium">{t.timer.over}</h3>
          <p className="text-base text-ink-muted">{said}</p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => startByTap(go.type)}
              data-changes=""
              disabled={startNext.isPending || both.isPending}
              className="flex h-11 items-center justify-center gap-2 rounded-lg bg-ink font-medium text-paper disabled:opacity-50"
            >
              <Icon name={go.type === "focus" ? "timer" : "cup"} size={16} />
              {over ? words.next[go.type] : t.timer.next[go.type].action} · {t.time.minutes(go.minutes)}
            </button>
            <button type="button" onClick={later} className="h-11 rounded-lg font-medium">
              {t.timer.later}
            </button>
          </div>
          {(startNext.isError || both.isError) && (
            <p role="alert" className="text-center text-sm text-danger">
              {t.messages.MSG04}
            </p>
          )}
        </>
      )}
    </ConfirmDialog>
  );
}
