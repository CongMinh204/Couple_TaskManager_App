"use client";

import { wholeValue } from "@/lib/whole-value";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { CancelButton, Popup } from "@/components/ui/popup";
import { SONGS, songUrl, type SongId } from "@/constants/songs";
import { useUpdateSettings } from "@/hooks/use-account";
import { named } from "@/i18n/named";
import { useTexts } from "@/i18n/use-texts";
import { playEndSound, unlockEndSound } from "@/lib/end-sound";
import { errorText } from "@/lib/error-text";
import { chosenVolume, tryingSong } from "@/lib/focus-music";
import { END_BELLS, sessionMinutes, type EndBell } from "@/shared/settings-schema";
import { ErrorLine } from "./popup-parts";
import type { PopupProps } from "./settings-popup";

const LENGTHS = [
  { name: "pomodoroMinutes", type: "focus" },
  { name: "shortBreakMinutes", type: "short_break" },
  { name: "longBreakMinutes", type: "long_break" },
] as const;
const STEP = 5;

/** The next multiple of 5 up or down, from 1 to 180. Other minutes are typed. */
function step(minutes: number, up: boolean): number {
  const next = up ? (Math.floor(minutes / STEP) + 1) * STEP : (Math.ceil(minutes / STEP) - 1) * STEP;
  return Math.min(Math.max(next, 1), 180);
}

/** "Thời lượng phiên" (BR-25). */
export function LengthsPopup({ settings, onClose }: PopupProps) {
  const t = useTexts();
  const update = useUpdateSettings();
  const [text, setText] = useState(() => Object.fromEntries(LENGTHS.map(({ name }) => [name, String(settings[name])])));
  const [refused, setRefused] = useState(false);
  const set = (name: string, minutes: string) => {
    setText({ ...text, [name]: minutes });
    setRefused(false);
  };
  const save = () => {
    const minutes = Object.fromEntries(LENGTHS.map(({ name }) => [name, Number(text[name])]));
    if (Object.values(minutes).some((m) => !sessionMinutes.safeParse(m).success)) return setRefused(true);
    update.mutate(minutes, { onSuccess: onClose });
  };
  return (
    <Popup
      title={t.settings.popups.lengths}
      description={t.settings.popups.lengthsWords}
      onClose={onClose}
      onSave={save}
      footer={
        <>
          <CancelButton />
          <Button type="submit" size="popup" disabled={update.isPending}>
            {t.common.save}
          </Button>
        </>
      }
    >
      {LENGTHS.map(({ name, type }) => {
        const label = t.timer.types[type];
        const button = (icon: "minus" | "plus", verb: string) => (
          <button
            type="button"
            aria-label={`${verb}: ${label}`}
            onClick={() => set(name, String(step(Number(text[name]), icon === "plus")))}
            className="grid size-10 flex-none place-items-center rounded-lg border border-outline bg-surface"
          >
            <Icon name={icon} size={16} />
          </button>
        );
        return (
          <div key={name} className="flex items-center gap-2.5 border-t border-hairline py-[9px]">
            <span className="flex-1 font-medium">{label}</span>
            {button("minus", t.settings.popups.less)}
            <input
              aria-label={label}
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              value={text[name]}
              {...wholeValue}
              onChange={(e) => set(name, e.target.value.replace(/\D/g, ""))}
              className="h-10 w-[52px] rounded-lg border border-outline bg-paper text-center font-semibold outline-none focus:border-ink"
            />
            {button("plus", t.settings.popups.more)}
            <span className="w-8 text-[13px] text-ink-muted">{t.time.minuteWord(Number(text[name]))}</span>
          </div>
        );
      })}
      <ErrorLine>{refused ? t.messages.MSG19 : update.isError && errorText(t, update.error)}</ErrorLine>
    </Popup>
  );
}

/** Plays one song at a time; the music of a running session waits. */
function useTriedSong() {
  const audio = useRef<HTMLAudioElement>(null);
  const [tried, setTried] = useState<SongId | null>(null);
  const play = (id: SongId | null) => {
    setTried(id);
    tryingSong(!!id);
    const el = (audio.current ??= new Audio());
    el.onended = el.onerror = () => play(null);
    if (!id) return el.pause();
    el.src = songUrl(id);
    el.volume = chosenVolume();
    el.play().catch(() => {}); // Another song was pressed, or it cannot be loaded: see `onerror`.
  };
  useEffect(
    () => () => {
      audio.current?.pause();
      tryingSong(false);
    },
    [],
  );
  return { tried, play };
}

/** "Bài được phát": at least one stays. */
export function SongsPopup({ settings: { skippedSongs }, onClose, say }: PopupProps) {
  const t = useTexts();
  const update = useUpdateSettings();
  const { tried, play } = useTriedSong();
  const toggle = (id: SongId) =>
    update.mutate(
      { skippedSongs: skippedSongs.includes(id) ? skippedSongs.filter((s) => s !== id) : [...skippedSongs, id] },
      { onError: (e) => say(errorText(t, e)) },
    );
  return (
    <Popup
      tall
      title={t.settings.songs}
      description={t.settings.popups.songsWords}
      onClose={onClose}
      footer={
        <>
          <a
            href="/music/credits.txt"
            target="_blank"
            rel="noreferrer"
            className="mr-auto text-[13px] text-ink-muted underline"
          >
            {t.settings.popups.songSources}
          </a>
          <Button size="popup" onClick={onClose}>
            {t.common.done}
          </Button>
        </>
      }
    >
      <ul>
        {SONGS.map(({ id, title, by, length }) => {
          const on = !skippedSongs.includes(id);
          const playing = tried === id;
          return (
            <li key={id} className="flex items-center gap-3 border-t border-hairline px-1 py-[7px]">
              <button
                type="button"
                aria-label={playing ? t.settings.popups.stopSong(title) : t.settings.popups.trySong(title)}
                onClick={() => play(playing ? null : id)}
                className={`grid size-[34px] flex-none place-items-center rounded-[10px] ${playing ? "bg-highlight" : "bg-track"}`}
              >
                <Icon name={playing ? "pause" : "play"} size={15} />
              </button>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                aria-label={t.settings.popups.playSong(title)}
                disabled={on && skippedSongs.length === SONGS.length - 1}
                onClick={() => toggle(id)}
                className="group flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block leading-[1.3] font-medium">{title}</span>
                  <span className="text-[12px] text-ink-muted">
                    {by} · {length}
                  </span>
                </span>
                <span className="grid size-6 flex-none place-items-center rounded-[7px] border-[1.5px] border-ink-muted text-paper group-disabled:opacity-50 group-aria-checked:border-ink group-aria-checked:bg-ink">
                  {on && <Icon name="check" size={15} strokeWidth={2.4} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Popup>
  );
}

/** "Chuông báo" (UC-22). */
export function BellPopup({ settings: { endBell }, onClose, say }: PopupProps) {
  const t = useTexts();
  const update = useUpdateSettings();
  const pick = (bell: EndBell) => bell !== endBell && update.mutate({ endBell: bell }, { onError: (e) => say(errorText(t, e)) });
  return (
    <Popup
      title={t.settings.bell}
      description={t.settings.popups.bellWords}
      onClose={onClose}
      footer={
        <Button size="popup" onClick={onClose}>
          {t.common.done}
        </Button>
      }
    >
      <div role="radiogroup" aria-label={t.settings.bell}>
        {named(END_BELLS, t.settings.bells).map(({ value, label }) => {
          const picked = value === endBell;
          return (
            <div key={value} className={`-mx-2 flex min-h-[50px] items-center gap-3 rounded-lg px-2 ${picked ? "bg-highlight font-semibold" : ""}`}>
              <button
                type="button"
                role="radio"
                aria-checked={picked}
                onClick={() => pick(value)}
                className="flex min-h-[50px] flex-1 items-center gap-3 text-left"
              >
                <span className="flex-1">{label}</span>
                {picked && <Icon name="check" size={18} strokeWidth={2.2} />}
              </button>
              {value !== "off" && (
                <button
                  type="button"
                  aria-label={t.settings.popups.tryBell(label)}
                  onClick={() => void unlockEndSound().then(() => playEndSound(value))}
                  className="grid size-10 flex-none place-items-center rounded-[10px] bg-track"
                >
                  <Icon name="play" size={16} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Popup>
  );
}
