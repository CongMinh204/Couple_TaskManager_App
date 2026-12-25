"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icons";
import { message } from "@/constants/messages";
import { useSession, useSettings } from "@/hooks/use-account";
import { useMusicWithSession } from "@/hooks/use-focus-music";
import { useSnowParties } from "@/hooks/use-palette";
import { timerKeys, useTimerCommand, useTimerState, type TimerState } from "@/hooks/use-timer";
import { playEndSound, unlockEndSound } from "@/lib/end-sound";
import { musicGoesOn, musicHere, musicNotHere } from "@/lib/focus-music";
import { snowParty } from "@/lib/snow-party";
import { onEveryTap } from "@/lib/taps";
import { localDate } from "@/lib/task-groups";
import { CYCLE, focusDone, isFocus, nextType, startedOn, taskToContinue, timeLeft } from "@/lib/timer";
import type { TimerSessionDto } from "@/server/dtos/timer";
import { usualMinutes } from "./timer-format";

const MINUTE = 60_000;

type Next = ReturnType<typeof nextType>;
const TEXTS: Record<Next, { said: string; action: string }> = {
  short_break: { said: "Bạn đã xong một phiên tập trung. Bắt đầu nghỉ ngắn?", action: "Bắt đầu nghỉ ngắn" },
  long_break: { said: `Bạn đã xong ${CYCLE} phiên tập trung. Bắt đầu nghỉ dài?`, action: "Bắt đầu nghỉ dài" },
  focus: { said: "Bạn đã nghỉ xong. Bắt đầu phiên tập trung?", action: "Bắt đầu Pomodoro" },
};

/**
 * UC-22 while the app is open, on every screen: plays the music of the session, saves the session at its end,
 * then vibrates, rings the bell and proposes the next session (SC-07 "Hết giờ"), or starts it when Settings say so.
 */
export function SessionEnd() {
  useMusicWithSession();
  const client = useQueryClient();
  const timeZone = useSession().data?.timeZone;
  const settings = useSettings().data?.settings;
  const state = useTimerState().data;
  const complete = useTimerCommand();
  const startNext = useTimerCommand();
  const parties = useSnowParties();
  const [next, setNext] = useState<Next>();
  const told = useRef<string>(undefined);

  const session = state?.session;
  const skew = state?.skew ?? 0;
  const ready = !!timeZone && !!settings;

  const start = (type: Next) => {
    const now = client.getQueryData<TimerState>(timerKeys.state);
    if (!settings || !now) return;
    const task = isFocus(type) ? taskToContinue(now.recent) : null;
    startNext.mutate(
      { action: "start", type, minutes: usualMinutes(settings)[type], task },
      { onSuccess: () => setNext(undefined), onError: musicNotHere },
    );
  };
  const startByTap = (type: Next) => {
    musicHere(null, isFocus(type) && settings?.focusMusic ? settings.skippedSongs : null);
    start(type);
  };

  const finish = useEffectEvent(async (ended: TimerSessionDto) => {
    // Offline the end is still told; the server saves the session with the next request.
    await complete.mutateAsync({ action: "complete", id: ended.id }).catch(() => null);
    const now = client.getQueryData<TimerState>(timerKeys.state);
    // Another device may have stopped, paused or deleted it, or already started the next one.
    if (!now || now.session || !now.recent.some((s) => s.id === ended.id)) return;
    if (!timeZone || !settings || told.current === ended.id) return;
    told.current = ended.id;
    const late = Date.now() + now.skew - Date.parse(ended.endsAt);
    if (late > 60 * MINUTE) return; // Found long after: it is in the history.

    const today = startedOn(now.recent, localDate(new Date(Date.now() + now.skew), timeZone), timeZone);
    const type = nextType(ended.type, focusDone(today));
    navigator.vibrate?.([300, 150, 300]);
    playEndSound(settings.endBell);
    if (parties && isFocus(ended.type)) snowParty();
    if (settings.autoStartNext && late < MINUTE) {
      musicGoesOn(ended.id);
      start(type);
    } else setNext(type);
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

  const text = next && TEXTS[next];
  return (
    <ConfirmDialog
      open={!!next && !session}
      onClose={() => setNext(undefined)}
      place="mx-auto mt-[calc(50dvh-122px)] mb-auto w-[calc(100%-50px)] max-w-[380px] min-[880px]:mt-[calc(50dvh-190px)]"
      content="gap-3.5 px-5 pt-[22px] pb-4"
    >
      {next && text && settings && (
        <>
          <h3 className="text-[17px] font-bold">Hết giờ!</h3>
          <p className="text-[14px] text-ink-muted">{text.said}</p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => startByTap(next)}
              disabled={startNext.isPending}
              className="flex h-[46px] items-center justify-center gap-2 rounded-lg bg-ink font-semibold text-paper disabled:opacity-50"
            >
              <Icon name={next === "focus" ? "timer" : "cup"} size={16} />
              {text.action} · {usualMinutes(settings)[next]} phút
            </button>
            <button type="button" onClick={() => setNext(undefined)} className="h-[46px] rounded-lg font-semibold">
              Để sau
            </button>
          </div>
          {startNext.isError && (
            <p role="alert" className="text-center text-[13px] text-danger">
              {message("MSG04")}
            </p>
          )}
        </>
      )}
    </ConfirmDialog>
  );
}
