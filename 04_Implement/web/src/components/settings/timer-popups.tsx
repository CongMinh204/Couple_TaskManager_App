"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { CancelButton, Popup } from "@/components/ui/popup";
import { message } from "@/constants/messages";
import { SONGS, songUrl, type SongId } from "@/constants/songs";
import { useUpdateSettings } from "@/hooks/use-account";
import { playEndSound, unlockEndSound } from "@/lib/end-sound";
import { errorText } from "@/lib/error-text";
import { tryingSong } from "@/lib/focus-music";
import { sessionMinutes, type EndBell } from "@/shared/settings-schema";
import { ErrorLine } from "./popup-parts";
import { BELL_OPTIONS } from "./settings-options";
import type { PopupProps } from "./settings-popup";

const LENGTHS = [
  { name: "pomodoroMinutes", label: "Pomodoro" },
  { name: "shortBreakMinutes", label: "Nghỉ ngắn" },
  { name: "longBreakMinutes", label: "Nghỉ dài" },
] as const;
const STEP = 5;

/** The next multiple of 5 up or down, from 1 to 180. Other minutes are typed. */
function step(minutes: number, up: boolean): number {
  const next = up ? (Math.floor(minutes / STEP) + 1) * STEP : (Math.ceil(minutes / STEP) - 1) * STEP;
  return Math.min(Math.max(next, 1), 180);
}

/** "Thời lượng phiên" (BR-25). */
export function LengthsPopup({ settings, onClose }: PopupProps) {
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
      title="Thời lượng phiên"
      description="Mỗi loại từ 1 đến 180 phút"
      onClose={onClose}
      onSave={save}
      footer={
        <>
          <CancelButton />
          <Button type="submit" size="popup" disabled={update.isPending}>
            Lưu
          </Button>
        </>
      }
    >
      {LENGTHS.map(({ name, label }) => {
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
            {button("minus", "Bớt")}
            <input
              aria-label={label}
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              value={text[name]}
              onChange={(e) => set(name, e.target.value.replace(/\D/g, ""))}
              className="h-10 w-[52px] rounded-lg border border-outline bg-paper text-center font-semibold outline-none focus:border-ink"
            />
            {button("plus", "Thêm")}
            <span className="w-8 text-[13px] text-ink-muted">phút</span>
          </div>
        );
      })}
      <ErrorLine>{refused ? message("MSG19") : update.isError && errorText(update.error)}</ErrorLine>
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
  const update = useUpdateSettings();
  const { tried, play } = useTriedSong();
  const toggle = (id: SongId) =>
    update.mutate(
      { skippedSongs: skippedSongs.includes(id) ? skippedSongs.filter((s) => s !== id) : [...skippedSongs, id] },
      { onError: (e) => say(errorText(e)) },
    );
  return (
    <Popup
      tall
      title="Bài được phát"
      description="Chỉ phát các bài có dấu, theo thứ tự ngẫu nhiên"
      onClose={onClose}
      footer={
        <>
          <a
            href="/music/credits.txt"
            target="_blank"
            rel="noreferrer"
            className="mr-auto text-[13px] text-ink-muted underline"
          >
            Nguồn nhạc và giấy phép
          </a>
          <Button size="popup" onClick={onClose}>
            Xong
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
                aria-label={playing ? `Dừng ${title}` : `Nghe thử ${title}`}
                onClick={() => play(playing ? null : id)}
                className={`grid size-[34px] flex-none place-items-center rounded-[10px] ${playing ? "bg-highlight" : "bg-track"}`}
              >
                <Icon name={playing ? "pause" : "play"} size={15} />
              </button>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                aria-label={`Phát bài ${title}`}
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
  const update = useUpdateSettings();
  const pick = (bell: EndBell) => bell !== endBell && update.mutate({ endBell: bell }, { onError: (e) => say(errorText(e)) });
  return (
    <Popup
      title="Chuông báo"
      description="Kêu một lần khi hết phiên và khi hết giờ nghỉ"
      onClose={onClose}
      footer={
        <Button size="popup" onClick={onClose}>
          Xong
        </Button>
      }
    >
      <div role="radiogroup" aria-label="Chuông báo">
        {BELL_OPTIONS.map(({ value, label }) => {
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
                  aria-label={`Nghe thử ${label}`}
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
