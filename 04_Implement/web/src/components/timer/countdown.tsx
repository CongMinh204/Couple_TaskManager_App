"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { ChipGroup } from "@/components/ui/chip-group";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icons";
import { SelectField } from "@/components/ui/select-field";
import { message } from "@/constants/messages";
import { useFocusMusic } from "@/hooks/use-focus-music";
import { useTaskGroups } from "@/hooks/use-tasks";
import { useNow, useTimerCommand, type TimerState } from "@/hooks/use-timer";
import { unlockEndSound } from "@/lib/end-sound";
import { musicHere, musicNotHere } from "@/lib/focus-music";
import { localDate } from "@/lib/task-groups";
import {
  countdownText,
  CYCLE,
  cyclePosition,
  focusDone,
  focusTotals,
  hoursMinutes,
  isFocus,
  startedOn,
  taskToContinue,
  timeLeft,
} from "@/lib/timer";
import type { SessionType, TaskRefDto, TimerSessionDto } from "@/server/dtos/timer";
import { SessionRow } from "./session-row";
import { TimerCard } from "./timer-card";
import { TYPE_LABELS, usualMinutes, type TimerSettings } from "./timer-format";

const TYPES: SessionType[] = ["focus", "short_break", "long_break", "custom"];
const AROUND = 754; // 2π × 120
const BARS = [8, 14, 18, 11, 16, 9, 13];

/** The song of the session. Its bars lie still while it cannot be heard. */
function NowPlaying({ title, playing }: { title: string; playing: boolean }) {
  return (
    <div className={`mt-[7px] flex flex-col items-center gap-0.5 min-[880px]:mt-2.5 ${playing ? "" : "text-ink-muted"}`}>
      <span aria-hidden="true" className="flex h-[18px] items-center gap-[3px]">
        {BARS.map((height, i) => (
          <i
            key={i}
            className={`block w-[3px] rounded-[2px] bg-current ${playing ? "animate-[equalizer_1.1s_ease-in-out_infinite] motion-reduce:animate-none" : ""}`}
            style={playing ? { height, animationDuration: `${1.1 + 0.17 * (i % 4)}s`, animationDelay: `${-0.23 * i}s` } : { height: 4 }}
          />
        ))}
      </span>
      <span className="max-w-40 truncate text-[13px] font-semibold min-[880px]:max-w-[190px]">{title}</span>
    </div>
  );
}

/** SC-07 field 4: the time left, as a ring that empties. Without a session it is full. */
function Ring({
  session,
  type,
  minutes,
  skew,
  position,
  children,
}: {
  session: TimerSessionDto | null;
  type: SessionType;
  minutes: number;
  skew: number;
  position: number;
  /** Under the place in the cycle. */
  children?: ReactNode;
}) {
  const now = useNow(!!session && !session.pausedAt) + skew;
  const total = minutes * 60_000;
  const left = session ? Math.min(total, timeLeft(session, now)) : total;
  return (
    <div className="@container relative grid size-[260px] place-items-center self-center min-[880px]:size-[300px] wide:size-[clamp(240px,100dvh-464px,440px)]">
      <svg
        viewBox="0 0 260 260"
        fill="none"
        strokeWidth={12}
        aria-hidden="true"
        className="absolute inset-0 size-full -rotate-90"
      >
        <circle cx={130} cy={130} r={120} className="stroke-track" />
        <circle
          cx={130}
          cy={130}
          r={120}
          strokeLinecap="round"
          strokeDasharray={AROUND}
          strokeDashoffset={AROUND * (1 - left / (total || 1))}
          className="stroke-ink"
        />
      </svg>
      <div className="relative text-center">
        <div className="text-[13px] text-ink-muted">{TYPE_LABELS[type]}</div>
        <div role="timer" className="text-[56px] leading-none font-semibold tracking-[-0.03em] min-[880px]:text-[20cqw]">
          {countdownText(left)}
        </div>
        <div className="text-[13px] text-ink-muted">
          Phiên {position}/{CYCLE}
        </div>
        {children}
      </div>
    </div>
  );
}

function TaskCard({ title }: { title: string }) {
  return (
    <>
      <span className="text-ink-muted">
        <Icon name="today" />
      </span>
      <span className="min-w-0 flex-1 break-words">
        <span className="block text-[12px] text-ink-muted">Việc đang tập trung</span>
        {title}
      </span>
      <Icon name="chevron" size={16} />
    </>
  );
}

const card = "flex items-center gap-3 rounded-[10px] border border-hairline bg-surface p-3 wide:w-full wide:max-w-[520px]";
const button =
  "flex h-[50px] min-w-24 flex-[0_1_128px] items-center justify-center gap-2 rounded-[14px] font-semibold disabled:opacity-50 min-[880px]:h-12 min-[880px]:rounded-xl";

/** UC-21, SC-07 "Hẹn giờ", with today's sessions beside it on computers: as high as the timer on wide windows. */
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
  const command = useTimerCommand();
  const music = useFocusMusic();
  const { isHidden } = usePendingDeletes();
  const taskGroups = useTaskGroups({});
  const groups = taskGroups.data;
  const [choice, setChoice] = useState<SessionType>("focus");
  const [custom, setCustom] = useState("45");
  // undefined: nothing was picked here; "": no task.
  const [picked, setPicked] = useState(askedTaskId);

  const { session, skew } = state;
  const recent = state.recent.filter((s) => !isHidden(s));
  const today = startedOn(recent, localDate(new Date(), timeZone), timeZone);
  const totals = focusTotals(today);
  const usual = usualMinutes(settings);

  const type = session?.type ?? choice;
  const minutes = session?.minutes ?? (choice === "custom" ? Number(custom) : usual[choice]);
  const invalid = !session && (minutes < 1 || minutes > 180);

  const todo = groups && {
    "Quá hạn": groups.overdue,
    "Hôm nay": groups.today.filter((t) => t.status === "todo"),
    "Sắp tới": groups.upcoming,
  };
  const tasks = Object.entries(todo ?? {}).flatMap(([group, list]) =>
    list.filter((t) => !isHidden(t)).map((t) => ({ ...t, group })),
  );
  const wanted = picked ?? taskToContinue(recent)?.id;
  const chosen = tasks.find((t) => t.id === wanted);

  const start = () => {
    void unlockEndSound();
    musicHere(null, isFocus(choice) && settings.focusMusic ? settings.skippedSongs : null);
    const task: TaskRefDto | null = isFocus(choice) && chosen ? { id: chosen.id, title: chosen.title, isDone: false } : null;
    command.mutate(
      { action: "start", type: choice, minutes, task },
      // After a break comes a focus session again.
      { onSuccess: () => !isFocus(choice) && setChoice("focus"), onError: musicNotHere },
    );
  };
  const change = (action: "pause" | "resume" | "stop") => {
    if (!session) return;
    // The same task stays picked for the next start.
    if (action === "stop" && isFocus(session.type)) setPicked(session.task?.id ?? "");
    if (action === "resume") musicHere(session.id, isFocus(session.type) && settings.focusMusic ? settings.skippedSongs : null);
    command.mutate({ action, id: session.id });
  };

  return (
    <div className="flex flex-col gap-3.5 min-[880px]:flex-row min-[880px]:flex-wrap min-[880px]:items-start min-[880px]:gap-6 wide:flex-1 wide:flex-nowrap wide:items-stretch wide:gap-5">
      <TimerCard
        label="Hẹn giờ"
        modePill={<div className="self-center min-[880px]:self-start wide:self-center">{modePill}</div>}
        className="min-[880px]:flex-[1_1_420px]"
      >
        <div className="flex flex-col gap-3.5 wide:flex-row wide:flex-wrap wide:justify-center">
          <ChipGroup
            label="Loại phiên"
            value={type}
            options={TYPES.map((t) => ({ value: t, label: t === "custom" ? TYPE_LABELS[t] : `${TYPE_LABELS[t]} ${usual[t]}` }))}
            onChange={setChoice}
            disabled={!!session}
            className="justify-center min-[880px]:justify-start"
          />
          {!session && choice === "custom" && (
            <div className="flex flex-col items-center gap-1 text-[13px] min-[880px]:items-start">
              <label className="flex items-center gap-2">
                Số phút
                <input
                  inputMode="numeric"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value.replace(/\D/g, "").slice(0, 3))}
                  aria-invalid={invalid}
                  className="w-14 rounded-md border border-outline bg-surface px-2 py-1 text-right text-[14px] outline-none focus:border-ink aria-[invalid=true]:border-danger"
                />
              </label>
              {invalid && <p className="text-danger">{message("MSG19")}</p>}
            </div>
          )}
        </div>
        <Ring session={session} type={type} minutes={minutes} skew={skew} position={cyclePosition(type, focusDone(today))}>
          {music.on && music.song && <NowPlaying title={music.song.title} playing={music.playing} />}
        </Ring>
        <div className="flex w-full justify-center gap-2.5">
          {session ? (
            <>
              <button
                type="button"
                onClick={() => change(session.pausedAt ? "resume" : "pause")}
                disabled={command.isPending}
                className={`${button} bg-track`}
              >
                <Icon name={session.pausedAt ? "play" : "timer"} size={16} />
                {session.pausedAt ? "Tiếp tục" : "Tạm dừng"}
              </button>
              <button type="button" onClick={() => change("stop")} disabled={command.isPending} className={`${button} bg-track`}>
                <Icon name="stop" size={16} />
                Dừng
              </button>
              {isFocus(session.type) && (
                <button
                  type="button"
                  aria-label={music.on ? "Nhạc: đang bật" : "Nhạc: đang tắt"}
                  onClick={() => music.turn(!music.on)}
                  className={`grid size-[50px] flex-none place-items-center rounded-[14px] min-[880px]:size-12 min-[880px]:rounded-xl ${
                    music.on ? "bg-highlight" : "bg-track text-ink-muted"
                  }`}
                >
                  <Icon name={music.on ? "note" : "noteOff"} />
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={start}
              disabled={invalid || command.isPending || (!!wanted && taskGroups.isPending)}
              className={`${button} bg-ink text-paper`}
            >
              <Icon name="play" size={16} />
              Bắt đầu
            </button>
          )}
        </div>
        {command.isError && (
          <p role="alert" className="text-center text-[13px] text-danger">
            {message("MSG04")}
          </p>
        )}
        {session
          ? session.task && (
              <Link href={`/tasks/${session.task.id}`} className={card}>
                <TaskCard title={session.task.title} />
              </Link>
            )
          : isFocus(choice) && (
              <SelectField
                label="Việc đang tập trung"
                value={chosen?.id ?? ""}
                options={[
                  { value: "", label: "Không gắn việc" },
                  ...tasks.map((t) => ({ value: t.id, label: t.title, group: t.group })),
                ]}
                onChange={setPicked}
                className={`${card} text-left`}
              >
                <TaskCard title={chosen?.title ?? "Không gắn việc"} />
              </SelectField>
            )}
      </TimerCard>

      <section
        aria-label="Phiên hôm nay"
        className="hidden min-w-0 flex-[1_1_374px] flex-col gap-1 rounded-[10px] border border-hairline bg-surface p-4 min-[880px]:flex wide:flex-[2_1_0]"
      >
        <div className="flex items-center justify-between">
          <b className="text-[15px]">Hôm nay</b>
          <span className="text-[13px] text-ink-muted">
            {hoursMinutes(totals.minutes)} · {totals.count} phiên
          </span>
        </div>
        {today.length > 0 ? (
          <div className="wide:relative wide:-mr-2 wide:min-h-60 wide:flex-1">
            <ul className="[scrollbar-width:thin] wide:absolute wide:inset-0 wide:overflow-y-auto wide:pr-2">
              {today.map((s) => (
                <SessionRow key={s.id} session={s} timeZone={timeZone} />
              ))}
            </ul>
          </div>
        ) : (
          <EmptyState icon="timer" className="wide:flex-1 wide:justify-center">
            Chưa có phiên nào hôm nay
          </EmptyState>
        )}
      </section>
    </div>
  );
}
