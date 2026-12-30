"use client";

import { wholeValue } from "@/lib/whole-value";
import { useState, type ReactNode } from "react";
import { SnowGlobe } from "@/components/noel/snow-globe";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { TaskLink } from "@/components/tasks/task-link";
import { ChipGroup } from "@/components/ui/chip-group";
import { Digits } from "@/components/ui/digits";
import { Icon } from "@/components/ui/icons";
import { SelectField } from "@/components/ui/select-field";
import { useFocusMusic } from "@/hooks/use-focus-music";
import { useTaskGroups } from "@/hooks/use-tasks";
import { useTimeLeft, useTimerCommand, type TimerState } from "@/hooks/use-timer";
import { useTexts } from "@/i18n/use-texts";
import { unlockEndSound } from "@/lib/end-sound";
import { musicHere, musicNotHere } from "@/lib/focus-music";
import { localDate } from "@/lib/task-groups";
import { countdownText, CYCLE, cyclePosition, focusDone, isFocus, startedOn, taskToContinue } from "@/lib/timer";
import type { TaskDto } from "@/server/dtos/task";
import type { SessionType, TaskRefDto, TimerSessionDto } from "@/server/dtos/timer";
import { MusicVolume } from "./music-volume";
import { TimeRing } from "./rings";
import { TimerCard } from "./timer-card";
import { usualMinutes, type TimerSettings } from "./timer-format";
import { TodayPanel } from "./today-panel";

const TYPES: SessionType[] = ["focus", "short_break", "long_break", "custom"];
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
      {/* The speaker sits in the row, not past the end of the song, so the two stay inside the ring together. */}
      <span className="flex max-w-full items-center gap-2">
        <span className="block max-w-40 min-w-0 truncate text-[13px] font-semibold min-[880px]:max-w-[150px]">{title}</span>
        <MusicVolume />
      </span>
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
  const t = useTexts();
  const total = minutes * 60_000;
  const counted = useTimeLeft({ session, skew });
  const left = session ? counted : total;
  const gone = 1 - left / (total || 1);
  return (
    <div className="@container relative grid size-[260px] place-items-center self-center min-[880px]:size-[300px] wide:size-[clamp(240px,var(--screen)-464px,440px)]">
      <SnowGlobe gone={gone} className="inset-[5.4%]" />
      <TimeRing gone={gone} />
      <div className="night relative text-center">
        <div className="text-[13px] text-ink-muted">{t.timer.types[type]}</div>
        <div role="timer" className="text-[56px] leading-none font-semibold tracking-[-0.03em] min-[880px]:text-[20cqw]">
          <Digits>{countdownText(left)}</Digits>
        </div>
        <div className="text-[13px] text-ink-muted">
          {t.timer.position(position, CYCLE)}
        </div>
        {children}
      </div>
    </div>
  );
}

function TaskCard({ title }: { title: string }) {
  const t = useTexts();
  return (
    <>
      <span className="text-ink-muted">
        <Icon name="today" />
      </span>
      <span className="min-w-0 flex-1 break-words">
        <span className="block text-[12px] text-ink-muted">{t.timer.task}</span>
        {title}
      </span>
      <Icon name="chevron" size={16} />
    </>
  );
}

const taskRef = ({ id, title, priority, seriesId, status }: TaskDto): TaskRefDto => ({
  id,
  title,
  priority,
  seriesId,
  isDone: status === "done",
});

const card = "flex items-center gap-3 rounded-[10px] border border-hairline bg-surface p-3 wide:w-full wide:max-w-[520px]";
const button =
  "flex h-[50px] min-w-24 flex-[0_1_128px] items-center justify-center gap-2 rounded-[14px] font-semibold disabled:opacity-50 min-[880px]:h-12 min-[880px]:rounded-xl";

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
  const usual = usualMinutes(settings);

  const type = session?.type ?? choice;
  const minutes = session?.minutes ?? (choice === "custom" ? Number(custom) : usual[choice]);
  const invalid = !session && (minutes < 1 || minutes > 180);

  const todo: [string, TaskDto[]][] = groups
    ? [
        [t.tasks.groups.overdue, groups.overdue],
        [t.tasks.groups.today, groups.today.filter((task) => task.status === "todo")],
        [t.tasks.groups.upcoming, groups.upcoming],
      ]
    : [];
  const tasks = todo.flatMap(([group, list]) =>
    list.filter((task) => !isHidden(task)).map((task) => ({ ...task, group })),
  );
  const wanted = picked ?? taskToContinue(recent)?.id;
  const chosen = tasks.find((task) => task.id === wanted);

  const start = () => {
    void unlockEndSound();
    musicHere(null, isFocus(choice) && settings.focusMusic ? settings.skippedSongs : null);
    command.mutate(
      { action: "start", type: choice, minutes, task: isFocus(choice) && chosen ? taskRef(chosen) : null },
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
        label={t.timer.modes.countdown}
        modePill={<div className="self-center min-[880px]:self-start wide:self-center">{modePill}</div>}
        className="min-[880px]:flex-[1_1_420px]"
      >
        <div className="flex flex-col gap-3.5 wide:flex-row wide:flex-wrap wide:justify-center">
          <ChipGroup
            label={t.timer.type}
            value={type}
            options={TYPES.map((kind) => ({ value: kind, label: kind === "custom" ? t.timer.types[kind] : `${t.timer.types[kind]} ${usual[kind]}` }))}
            onChange={setChoice}
            disabled={!!session}
            className="justify-center min-[880px]:justify-start"
          />
          {!session && choice === "custom" && (
            <div className="flex flex-col items-center gap-1 text-[13px] min-[880px]:items-start">
              <label className="flex items-center gap-2">
                {t.timer.length}
                <input
                  inputMode="numeric"
                  value={custom}
                  {...wholeValue}
                  onChange={(e) => setCustom(e.target.value.replace(/\D/g, "").slice(0, 3))}
                  aria-invalid={invalid}
                  className="w-14 rounded-md border border-outline bg-surface px-2 py-1 text-right text-[14px] outline-none focus:border-ink aria-[invalid=true]:border-danger"
                />
              </label>
              {invalid && <p className="text-danger">{t.messages.MSG19}</p>}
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
                data-changes=""
                disabled={command.isPending}
                className={`${button} bg-track`}
              >
                <Icon name={session.pausedAt ? "play" : "timer"} size={16} />
                {session.pausedAt ? t.timer.resume : t.timer.pause}
              </button>
              <button type="button" onClick={() => change("stop")} data-changes="" disabled={command.isPending} className={`${button} bg-track`}>
                <Icon name="stop" size={16} />
                {t.timer.stop}
              </button>
              {isFocus(session.type) && (
                <button
                  type="button"
                  aria-label={music.on ? t.timer.musicOn : t.timer.musicOff}
                  onClick={() => music.turn(!music.on)}
                  // Silence needs no connection, nor does the music that was only silenced here.
                  data-changes={music.on || settings.focusMusic ? undefined : ""}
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
              data-changes=""
              disabled={invalid || command.isPending || (!!wanted && taskGroups.isPending)}
              className={`${button} bg-ink text-paper`}
            >
              <Icon name="play" size={16} />
              {t.timer.start}
            </button>
          )}
        </div>
        {command.isError && (
          <p role="alert" className="text-center text-[13px] text-danger">
            {t.messages.MSG04}
          </p>
        )}
        {session
          ? session.task && (
              <TaskLink popup id={session.task.id} className={card}>
                <TaskCard title={session.task.title} />
              </TaskLink>
            )
          : isFocus(choice) && (
              <SelectField
                label={t.timer.task}
                value={chosen?.id ?? ""}
                options={[
                  { value: "", label: t.timer.noTask },
                  ...tasks.map((task) => ({ value: task.id, label: task.title, group: task.group })),
                ]}
                onChange={setPicked}
                className={`${card} text-left`}
              >
                <TaskCard title={chosen?.title ?? t.timer.noTask} />
              </SelectField>
            )}
      </TimerCard>

      <TodayPanel sessions={today} timeZone={timeZone} />
    </div>
  );
}
