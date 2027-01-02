"use client";

import { wholeValue } from "@/lib/whole-value";
import { useState, type ReactNode } from "react";
import { Midnight } from "@/components/new-year/hanoi";
import { SnowGlobe } from "@/components/noel/snow-globe";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { clock } from "@/components/tasks/task-format";
import { TaskLink } from "@/components/tasks/task-link";
import { Avatar } from "@/components/ui/avatar";
import { ChipGroup } from "@/components/ui/chip-group";
import { Digits } from "@/components/ui/digits";
import { Icon } from "@/components/ui/icons";
import { useFocusMusic } from "@/hooks/use-focus-music";
import { usePartnerSession, useTimeLeft, useTimerCommand, type TimerState } from "@/hooks/use-timer";
import { useCountIn, useCouple, useTogetherCommand } from "@/hooks/use-together";
import { useTexts } from "@/i18n/use-texts";
import { unlockEndSound } from "@/lib/end-sound";
import { musicHere, musicNotHere } from "@/lib/focus-music";
import { localDate } from "@/lib/task-groups";
import { countdownText, CYCLE, cyclePosition, focusDone, isFocus, startedOn } from "@/lib/timer";
import type { TaskDto } from "@/server/dtos/task";
import type { SessionType, TaskRefDto, TimerSessionDto } from "@/server/dtos/timer";
import { card, FocusTaskField, Half, half, TaskCard, useFocusTask } from "./session-task";
import { MusicVolume } from "./music-volume";
import { TimeRing } from "./rings";
import { columns, TimerCard } from "./timer-card";
import { usualMinutes, type TimerSettings } from "./timer-format";
import { TodayPanel } from "./today-panel";
import { LeaveDialog, RingPair, usePartnerCard } from "./together";

const TYPES: SessionType[] = ["focus", "short_break", "long_break", "custom"];
const BARS = [8, 14, 18, 11, 16, 9, 13];

/** The song of the session. Its bars lie still while it cannot be heard. */
function NowPlaying({ title, playing }: { title: string; playing: boolean }) {
  return (
    <div className={`mt-2 flex flex-col items-center gap-1 ${playing ? "" : "text-ink-muted"}`}>
      <span aria-hidden="true" className="flex h-5 items-center gap-1">
        {BARS.map((height, i) => (
          <i
            key={i}
            className={`block w-[3px] rounded-xs bg-current ${playing ? "animate-[equalizer_1.1s_ease-in-out_infinite] motion-reduce:animate-none" : ""}`}
            style={playing ? { height, animationDuration: `${1.1 + 0.17 * (i % 4)}s`, animationDelay: `${-0.23 * i}s` } : { height: 4 }}
          />
        ))}
      </span>
      <span className="relative">
        <span className="block max-w-40 truncate text-sm font-medium min-[880px]:max-w-48">{title}</span>
        <MusicVolume />
      </span>
    </div>
  );
}

/** SC-07 field 4: the time left, as a ring that empties. Without a session it is full. */
function Ring({
  session,
  minutes,
  skew,
  over,
  under,
  count,
  pair,
  children,
}: {
  session: TimerSessionDto | null;
  minutes: number;
  skew: number;
  /** What it is, and with whom. */
  over: string;
  /** The place in the cycle. */
  under: string;
  /** 3, 2, 1 before both begin, in place of the time. */
  count: number;
  /** The pictures of both, on the line. */
  pair: ReactNode;
  /** Under the place in the cycle. */
  children?: ReactNode;
}) {
  const total = minutes * 60_000;
  const counted = useTimeLeft({ session, skew });
  const left = session ? counted : total;
  const gone = 1 - left / (total || 1);
  return (
    <div className="@container relative grid size-[260px] place-items-center self-center min-[880px]:size-[300px] wide:size-[clamp(240px,var(--screen)-464px,440px)]">
      <SnowGlobe gone={gone} className="inset-[5.4%]" />
      <Midnight gone={gone} left={left} className="inset-[5.4%]" />
      <TimeRing gone={gone} />
      <div className="night relative text-center">
        <div key={over} className="fade-in mx-auto max-w-[74cqw] truncate text-sm text-ink-muted">
          {over}
        </div>
        <div role="timer" className="text-[20cqw] leading-none font-medium tracking-[-0.03em]">
          {count ? (
            <span key={count} className="rise inline-block">
              {count}
            </span>
          ) : (
            <Digits>{countdownText(left)}</Digits>
          )}
        </div>
        <div className="text-sm text-ink-muted">{under}</div>
        {children}
      </div>
      {pair}
    </div>
  );
}

const taskRef = ({ id, title, priority, seriesId, status }: TaskDto): TaskRefDto => ({
  id,
  title,
  priority,
  seriesId,
  isDone: status === "done",
});

const button =
  "flex h-11 min-w-fit flex-[0_1_128px] items-center justify-center gap-2 rounded-lg px-3 font-medium disabled:opacity-50 max-[359px]:min-w-24 max-[359px]:px-0";

/** UC-21, SC-07 "Hẹn giờ", with today's sessions beside it on computers. */
export function Countdown({
  state,
  settings,
  timeZone,
  askedTaskId,
  modePill,
}: {
  state: TimerState;
  settings: TimerSettings;
  timeZone: string;
  /** From the clock button or "Bắt đầu" of a task. */
  askedTaskId?: string;
  modePill: ReactNode;
}) {
  const t = useTexts();
  const words = t.timer.together;
  const me = useCouple();
  const command = useTimerCommand();
  const both = useTogetherCommand();
  const music = useFocusMusic();
  const { isHidden } = usePendingDeletes();
  const live = usePartnerSession(me?.partner.id).session;
  const [choice, setChoice] = useState<SessionType>("focus");
  const [custom, setCustom] = useState("45");
  const [leaving, setLeaving] = useState(false);

  const { session, skew, together } = state;
  const recent = state.recent.filter((s) => !isHidden(s));
  const today = startedOn(recent, localDate(new Date(), timeZone), timeZone);
  const usual = usualMinutes(settings);
  const task = useFocusTask(recent, askedTaskId);
  const name = me?.partner.displayName ?? "";

  const joined = session && together?.state === "joined" ? together : null;
  /** The user waits for the answer to their invitation, and has not begun alone. */
  const waiting = !session && together?.state === "asking" ? together : null;
  /** The partner waits for the user, or is in a session that the user can come into. */
  const open = !session && (together?.state === "asked" || (!together && !!live));
  const count = useCountIn(joined && session, skew);
  const partnerCard = usePartnerCard(together, session);
  /** Of the user, once there is a card of the partner beside theirs. */
  const picture = me && partnerCard && <Avatar name={me.displayName} src={me.avatarUrl} size={20} plain />;

  const type = session?.type ?? waiting?.type ?? choice;
  const minutes = joined?.minutes ?? session?.minutes ?? waiting?.minutes ?? (choice === "custom" ? Number(custom) : usual[choice]);
  const invalid = !session && !waiting && (minutes < 1 || minutes > 180);
  const busy = command.isPending || both.isPending;
  const songs = settings.focusMusic ? settings.skippedSongs : null;

  const start = () => {
    void unlockEndSound();
    musicHere(null, isFocus(choice) ? songs : null);
    command.mutate(
      { action: "start", type: choice, minutes, task: isFocus(choice) && task.chosen ? taskRef(task.chosen) : null },
      // After a break comes a focus session again.
      { onSuccess: () => !isFocus(choice) && setChoice("focus"), onError: musicNotHere },
    );
  };
  const change = (action: "pause" | "resume" | "stop") => {
    if (!session) return;
    // The same task stays picked for the next start.
    if (action === "stop" && isFocus(session.type)) task.pick(session.task?.id ?? "");
    if (action === "resume") musicHere(session.id, isFocus(session.type) ? songs : null);
    command.mutate({ action, id: session.id });
  };
  const taskId = task.chosen?.id ?? null;
  const invite = () => {
    if (!isFocus(choice)) return;
    // The tap of now lets the bell and the music sound once the partner is there.
    void unlockEndSound();
    musicHere(null, null);
    both.mutate({ action: "ask", type: choice, minutes, taskId }, { onError: musicNotHere });
  };
  const join = () => {
    void unlockEndSound();
    musicHere(null, songs);
    // It may have ended just now.
    const onSuccess = ({ session }: TimerState) => session || musicNotHere();
    both.mutate({ action: "join", taskId }, { onSuccess, onError: musicNotHere });
  };
  const leave = () => {
    setLeaving(false);
    if (!session) return;
    if (isFocus(session.type)) task.pick(session.task?.id ?? "");
    // The partner may have left a moment ago. Then it is the user's alone, and stops as well.
    const onSuccess = (now: TimerState) => now.session?.id === session.id && command.mutate({ action: "stop", id: session.id });
    both.mutate({ action: "leave" }, { onSuccess });
  };

  const over = waiting
    ? words.waiting(name)
    : !joined
      ? t.timer.types[type]
      : count
        ? words.begins
        : joined.pausedBy
          ? joined.pausedBy === "me"
            ? words.pausedByMe
            : words.pausedBy(name)
          : isFocus(type)
            ? words.focusWith(name)
            : words.restWith(name);
  const under = waiting
    ? words.openUntil(clock(waiting.until, timeZone))
    : t.timer.position(joined?.position ?? cyclePosition(type, focusDone(today)), CYCLE);

  return (
    <div className={columns}>
      <TimerCard
        label={t.timer.modes.countdown}
        modePill={<div className="self-center min-[880px]:self-start wide:self-center">{modePill}</div>}
        className="min-[880px]:flex-[1_1_420px]"
      >
        <div className="flex flex-col gap-4 wide:flex-row wide:flex-wrap wide:justify-center">
          <ChipGroup
            label={t.timer.type}
            value={type}
            options={TYPES.map((kind) => ({ value: kind, label: kind === "custom" ? t.timer.types[kind] : `${t.timer.types[kind]} ${usual[kind]}` }))}
            onChange={setChoice}
            disabled={!!session || !!waiting}
            className="max-[879px]:grid max-[879px]:grid-cols-2 max-[879px]:*:justify-center"
          />
          {!session && !waiting && choice === "custom" && (
            <div className="flex flex-col items-center gap-1 text-sm min-[880px]:items-start">
              <label className="flex items-center gap-2">
                {t.timer.length}
                <input
                  inputMode="numeric"
                  value={custom}
                  {...wholeValue}
                  onChange={(e) => setCustom(e.target.value.replace(/\D/g, "").slice(0, 3))}
                  aria-invalid={invalid}
                  className="h-9 w-14 rounded-lg border border-outline bg-surface px-3 text-right text-base min-[880px]:h-8 outline-none focus:border-ink aria-[invalid=true]:border-danger"
                />
              </label>
              {invalid && <p className="text-danger">{t.messages.MSG19}</p>}
            </div>
          )}
        </div>
        <Ring session={session} minutes={minutes} skew={skew} over={over} under={under} count={count} pair={<RingPair shared={together} />}>
          {music.on && music.song && <NowPlaying title={music.song.title} playing={music.playing} />}
        </Ring>
        <div className="flex w-full justify-center gap-3">
          {waiting ? (
            <>
              <button
                type="button"
                onClick={() => {
                  musicHere(null, songs);
                  both.mutate({ action: "first" });
                }}
                data-changes=""
                disabled={busy}
                className={`${button} bg-track`}
              >
                <Icon name="play" size={16} />
                {words.first}
              </button>
              <button
                type="button"
                onClick={() => {
                  musicNotHere();
                  both.mutate({ action: "cancel" });
                }}
                data-changes=""
                disabled={busy}
                className={`${button} bg-track`}
              >
                <Icon name="close" size={16} />
                {words.cancel}
              </button>
            </>
          ) : session ? (
            <>
              <button
                type="button"
                onClick={() => change(session.pausedAt ? "resume" : "pause")}
                data-changes=""
                disabled={busy || count > 0}
                className={`${button} bg-track`}
              >
                <Icon name={session.pausedAt ? "play" : "pause"} size={16} />
                {session.pausedAt ? t.timer.resume : t.timer.pause}
              </button>
              <button
                type="button"
                // A break is not counted: nothing is lost by leaving it.
                onClick={() => (!joined ? change("stop") : isFocus(session.type) ? setLeaving(true) : leave())}
                data-changes=""
                disabled={busy}
                className={`${button} bg-track`}
              >
                <Icon name={joined ? "signOut" : "stop"} size={16} />
                {joined ? words.leave : t.timer.stop}
              </button>
              {isFocus(session.type) && (
                <button
                  type="button"
                  aria-label={music.on ? t.timer.musicOn : t.timer.musicOff}
                  onClick={() => music.turn(!music.on)}
                  // Silence needs no connection, nor does the music that was only silenced here.
                  data-changes={music.on || settings.focusMusic ? undefined : ""}
                  className={`grid size-11 flex-none place-items-center rounded-lg ${
                    music.on ? "bg-highlight" : "bg-track text-ink-muted"
                  }`}
                >
                  <Icon name={music.on ? "note" : "noteOff"} />
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={start}
                data-changes=""
                disabled={invalid || busy || task.isLoading}
                className={`${button} ${open ? "bg-track" : "bg-ink text-paper"}`}
              >
                <Icon name="play" size={16} />
                {t.timer.start}
              </button>
              {me && isFocus(choice) && (
                <button
                  type="button"
                  onClick={open ? join : invite}
                  data-changes=""
                  disabled={(invalid && !open) || busy || task.isLoading}
                  className={`${button} ${open ? "flex-[0_1_160px] bg-ink text-paper" : "bg-track"}`}
                >
                  <Icon name="people" size={16} />
                  {open ? words.join : words.start}
                </button>
              )}
            </>
          )}
        </div>
        {(command.isError || both.isError) && (
          <p role="alert" className="text-center text-sm text-danger">
            {t.messages.MSG04}
          </p>
        )}
        {/* Alone it is as wide as the timer; beside the partner's each has a half. */}
        <div
          className={`grid empty:hidden wide:w-full ${picture ? "grid-cols-2 gap-3 wide:max-w-160" : "wide:max-w-130"}`}
        >
          {session ? (
            picture ? (
              session.task ? (
                <TaskLink popup id={session.task.id} className={half}>
                  <Half picture={picture} label={words.myTask}>
                    {session.task.title}
                  </Half>
                </TaskLink>
              ) : (
                <div className={half}>
                  <Half picture={picture} label={words.myTask}>
                    {t.timer.noTask}
                  </Half>
                </div>
              )
            ) : (
              session.task && (
                <TaskLink popup id={session.task.id} className={card}>
                  <TaskCard label={t.timer.task} title={session.task.title} />
                </TaskLink>
              )
            )
          ) : (
            isFocus(type) && (
              <FocusTaskField
                task={task}
                picture={picture}
                onPick={waiting ? (id) => both.mutate({ action: "ask", taskId: id || null }) : undefined}
              />
            )
          )}
          {partnerCard}
        </div>
        <LeaveDialog open={leaving && !!joined} onLeave={leave} onClose={() => setLeaving(false)} />
      </TimerCard>

      <TodayPanel sessions={today} timeZone={timeZone} />
    </div>
  );
}
