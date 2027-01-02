"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { clock } from "@/components/tasks/task-format";
import { TaskLink } from "@/components/tasks/task-link";
import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Digits } from "@/components/ui/digits";
import { Icon } from "@/components/ui/icons";
import { useSettings } from "@/hooks/use-account";
import { usePartnerSession, useTimeLeft, useTimerState } from "@/hooks/use-timer";
import { useCouple, useOwnTimer, useTogetherCommand, useTogetherWatch, type Couple } from "@/hooks/use-together";
import { useViewing } from "@/hooks/use-viewing";
import { useTexts } from "@/i18n/use-texts";
import { unlockEndSound } from "@/lib/end-sound";
import { musicHere, musicNotHere } from "@/lib/focus-music";
import { countdownText, isFocus } from "@/lib/timer";
import { isFresh, onShowInvitation, showInvitation } from "@/lib/together";
import type { TimerSessionDto, TogetherDto, TogetherNewsDto } from "@/server/dtos/timer";
import { FocusTaskField, Half, half, useFocusTask } from "./session-task";

/** Where the two pictures are on the line of the ring: beside each other while one waits, then over each other as in the logo. */
const PLACES = {
  none: ["scale-75 opacity-0", "translate-x-11 opacity-0"],
  asking: ["-translate-x-[21px]", "translate-x-[21px] *:first:opacity-45"],
  joined: ["-translate-x-[13px]", "translate-x-[13px]"],
};

/** The two of them at the top of the ring, in which it is `position: relative`. Who paused it has the sign for it. */
export function RingPair({ shared }: { shared: TogetherDto | null }) {
  const me = useCouple();
  if (!me) return null;
  const pausedBy = shared?.state === "joined" ? shared.pausedBy : null;
  const [mine, theirs] = PLACES[shared?.state === "asking" || shared?.state === "joined" ? shared.state : "none"];
  const look =
    "absolute -top-4 -left-4 rounded-full bg-paper ring-[3px] ring-paper transition-[translate,scale,opacity] duration-500 ease-(--ease) *:first:transition-opacity *:first:duration-500 wide:bg-surface wide:ring-surface";
  return (
    <div aria-hidden="true" className="pointer-events-none absolute top-[3.85%] left-1/2 mt-1.5 size-0">
      <span className={`${look} ${theirs}`}>
        <Avatar name={me.partner.ownName} src={me.partner.avatarUrl} size={32} partner />
        {pausedBy === "partner" && <PauseSign />}
      </span>
      <span className={`${look} ${mine}`}>
        <Avatar name={me.displayName} src={me.avatarUrl} size={32} />
        {pausedBy === "me" && <PauseSign />}
      </span>
    </div>
  );
}

const PauseSign = () => (
  <span className="fade-in absolute -right-1 -bottom-1.5 grid size-4.5 place-items-center rounded-full bg-paper text-ink shadow-raised">
    <svg viewBox="0 0 10 10" className="size-2.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <path d="M3 2v6M7 2v6" />
    </svg>
  </span>
);

/** What the partner is at, or how to get them in. Beside the user's own task; nothing if there is nothing to say. */
export function usePartnerCard(shared: TogetherDto | null, session: TimerSessionDto | null): ReactNode {
  const t = useTexts();
  const words = t.timer.together;
  const me = useCouple();
  const command = useTogetherCommand();
  const live = usePartnerSession(me?.partner.id);
  if (!me) return null;
  const { partner } = me;
  const name = partner.displayName;
  const look = `fade-in ${half}`;
  const picture = <Avatar name={partner.ownName} src={partner.avatarUrl} size={20} partner plain />;

  if (shared?.state === "joined") {
    const { type, task, isPrivate } = shared;
    if (!isFocus(type)) return null;
    if (task)
      return (
        <TaskLink popup id={task.id} className={look}>
          <Half picture={picture} label={words.taskOf(name)}>
            {task.title}
          </Half>
        </TaskLink>
      );
    return (
      <div className={look}>
        <Half picture={picture} label={words.taskOf(name)}>
          {isPrivate ? t.couple.privateTask : t.timer.noTask}
        </Half>
      </div>
    );
  }
  if (shared?.state === "asking") {
    // Before the user begins alone, the ring tells it.
    if (!session) return null;
    return (
      <div className={look}>
        <Half
          picture={picture}
          label={words.waiting(name)}
          after={
            <button
              type="button"
              data-changes=""
              disabled={command.isPending}
              onClick={() => command.mutate({ action: "cancel" })}
              className="-my-1.5 -mr-1 h-8 flex-none px-1 text-sm font-medium disabled:opacity-50"
            >
              {words.cancel}
            </button>
          }
        >
          {words.until(clock(shared.until, me.timeZone))}
        </Half>
      </div>
    );
  }
  if (shared?.state === "asked")
    return (
      <button type="button" onClick={showInvitation} className={look}>
        <Half picture={picture} label={words.waitsForYou(name)} after={<Icon name="chevron" size={16} />}>
          {words.see}
        </Half>
      </button>
    );
  if (live.session)
    return (
      <div className={look}>
        <Half picture={picture} label={words.focusing(name)}>
          {t.timer.left(<Digits>{countdownText(live.left)}</Digits>)}
        </Half>
      </div>
    );
  if (!session || !isFocus(session.type)) return null;
  return (
    <button type="button" data-changes="" disabled={command.isPending} onClick={() => command.mutate({ action: "ask" })} className={look}>
      <Half picture={<span className="opacity-45">{picture}</span>} label={name} after={<Icon name="plus" size={16} />}>
        {words.ask}
      </Half>
    </button>
  );
}

const window_ = { place: "m-auto w-[calc(100%-48px)] max-w-95", content: "gap-3 px-6 pt-6 pb-4" };
const first = "flex h-11 items-center justify-center gap-2 rounded-lg bg-ink font-medium text-paper disabled:opacity-50";
const second = "h-11 rounded-lg font-medium disabled:opacity-50";

/** The two beside each other, in a dialog. */
export function Pair({ me }: { me: Couple }) {
  return (
    <span className="mt-2 flex">
      <Avatar name={me.partner.ownName} src={me.partner.avatarUrl} size={36} partner />
      <span className="-ml-2 rounded-full ring-[3px] ring-paper">
        <Avatar name={me.displayName} src={me.avatarUrl} size={36} />
      </span>
    </span>
  );
}

type Joining = { title: string; onClose: () => void; onLater: () => void };

/** Into the partner's session: with their invitation, or from what they are at. The user says what they will do meanwhile. */
export function JoinDialog({ open, ...props }: { open: boolean } & Joining) {
  const me = useCouple();
  return (
    <ConfirmDialog open={open && !!me} onClose={props.onClose} {...window_}>
      {open && me && <JoinForm me={me} {...props} />}
    </ConfirmDialog>
  );
}

function JoinForm({ me, title, onClose, onLater }: { me: Couple } & Joining) {
  const t = useTexts();
  const words = t.timer.together;
  const state = useTimerState().data;
  const settings = useSettings().data?.settings;
  const command = useTogetherCommand();
  const toTimer = useOwnTimer();
  const task = useFocusTask(state?.recent ?? []);
  const live = usePartnerSession(me.partner.id);
  const asked = state?.together?.state === "asked" ? state.together : null;
  // Who invites shows their clock with it, also if they keep their sessions to themselves.
  const askedLeft = useTimeLeft({ session: asked?.running ?? null, skew: state?.skew });
  const left = asked ? askedLeft : live.left;
  const isRunning = asked ? !!asked.running : !!live.session;

  const join = () => {
    void unlockEndSound();
    musicHere(null, settings?.focusMusic ? settings.skippedSongs : null);
    command.mutate(
      { action: "join", taskId: task.chosen?.id ?? null },
      {
        onSuccess: ({ together }) => {
          onClose();
          if (together?.state === "joined") toTimer();
          // It is over, or the partner has taken the invitation back.
          else musicNotHere();
        },
        onError: musicNotHere,
      },
    );
  };
  return (
    <>
      <Pair me={me} />
      <div>
        <h3 className="text-lg font-medium">{title}</h3>
        <p className="text-base text-ink-muted">
          {t.timer.types[asked?.type ?? live.session?.type ?? "focus"]} ·{" "}
          {isRunning ? t.timer.left(<Digits>{countdownText(left)}</Digits>) : t.time.minutes(asked?.minutes ?? 0)}
        </p>
      </div>
      <FocusTaskField task={task} />
      {state?.session && <p className="text-sm text-ink-muted">{words.stopsOwn}</p>}
      <div className="flex flex-col gap-2">
        <button type="button" data-changes="" disabled={command.isPending || task.isLoading} onClick={join} className={first}>
          <Icon name="people" size={16} />
          {words.enter}
        </button>
        <button type="button" disabled={command.isPending} onClick={onLater} className={second}>
          {t.timer.later}
        </button>
      </div>
      {command.isError && (
        <p role="alert" className="text-center text-sm text-danger">
          {t.messages.MSG04}
        </p>
      )}
    </>
  );
}

/** The partner's invitation, on every screen. Closed without an answer it is still on the timer tab. */
function Invitation() {
  const t = useTexts();
  const me = useCouple();
  const shared = useTimerState().data?.together;
  const command = useTogetherCommand();
  const [closed, setClosed] = useState<string | null>();
  const until = shared?.state === "asked" ? shared.until : null;
  useEffect(() => onShowInvitation(() => setClosed(null)), []);
  return (
    <JoinDialog
      open={!!until && closed !== until}
      title={me ? t.timer.together.asksYou(me.partner.displayName) : ""}
      onClose={() => setClosed(until)}
      onLater={() => {
        setClosed(until);
        command.mutate({ action: "decline" });
      }}
    />
  );
}

/** Before the user leaves a focus session of both: it is not counted, as with "Dừng". */
export function LeaveDialog({ open, onLeave, onClose }: { open: boolean; onLeave: () => void; onClose: () => void }) {
  const t = useTexts();
  const words = t.timer.together;
  const me = useCouple();
  return (
    <ConfirmDialog open={open && !!me} onClose={onClose} {...window_}>
      {me && (
        <>
          <h3 className="text-lg font-medium">{words.leaveTitle}</h3>
          <p className="text-base text-ink-muted">{words.leaveSaid(me.partner.displayName)}</p>
          <div className="flex flex-col gap-2">
            <button type="button" data-changes="" onClick={onLeave} className={first}>
              {words.leave}
            </button>
            <button type="button" onClick={onClose} className={second}>
              {words.stay}
            </button>
          </div>
        </>
      )}
    </ConfirmDialog>
  );
}

/** How long a line about the partner stays while someone is there to read it. */
const SEEN_MS = 4500;
/** What the timer tab shows by itself. */
const SHOWN_THERE: TogetherNewsDto["what"][] = ["joined", "paused", "resumed", "next"];

/** What the partner has just done, in a line over the bottom of every screen. */
function TogetherNews() {
  const t = useTexts();
  const me = useCouple();
  const onTimer = usePathname() === "/timer";
  const { viewing } = useViewing();
  const state = useTimerState().data;
  /** When the last of the news was; "": there has been none. */
  const [known, setKnown] = useState<string>();
  const [shown, setShown] = useState<TogetherNewsDto | null>(null);

  const at = state && (state.news?.at ?? "");
  if (at !== undefined && at !== known) {
    setKnown(at);
    // What was there when the app was opened has been told before.
    if (known !== undefined) setShown(isFresh(state!) ? state!.news : null);
  }
  useEffect(() => {
    if (!shown) return;
    let id: ReturnType<typeof setTimeout>;
    const wait = () => {
      clearTimeout(id);
      if (!document.hidden) id = setTimeout(() => setShown(null), SEEN_MS);
    };
    wait();
    document.addEventListener("visibilitychange", wait);
    return () => {
      clearTimeout(id);
      document.removeEventListener("visibilitychange", wait);
    };
  }, [shown]);

  if (!shown || !me || (onTimer && viewing === "me" && SHOWN_THERE.includes(shown.what))) return null;
  return (
    <div
      key={shown.at}
      role="status"
      className="rise fixed inset-x-0 bottom-[calc(var(--tab-bar)+var(--notice))] z-20 mx-auto flex w-[calc(100%-32px)] max-w-[400px] items-center gap-3 rounded-lg bg-ink px-4 py-3 text-sm text-on-ink shadow-float min-[880px]:bottom-6"
    >
      <Avatar name={me.partner.ownName} src={me.partner.avatarUrl} size={20} partner plain />
      <span className="min-w-0 flex-1 wrap-break-word">{t.timer.together.news[shown.what](me.partner.displayName)}</span>
    </div>
  );
}

/** What comes from the partner on every screen: their invitation, and what they have just done in the session of both. */
export function Together() {
  useTogetherWatch();
  return (
    <>
      <Invitation />
      <TogetherNews />
    </>
  );
}
