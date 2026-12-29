import { APP_NAME } from "@/constants/app";
import { isChristmas, type Palette } from "@/constants/palettes";
import { SONGS, songUrl, type Song, type SongId } from "@/constants/songs";
import { onEveryTap } from "./taps";

/**
 * Music of a focus session. It plays only in the tab where the session was started, continued or its note was
 * pressed: other open tabs and devices just show the clock. There is one <audio> for all songs, because a tap
 * that starts it also allows the songs after it.
 */
export interface Music {
  /** The session that has its music here; `NEXT` is one that is being started here. */
  session: string | null;
  /** Silent until the next tap on the note: it was turned off, or stopped by a call or by the headphones. */
  held: boolean;
  /** A song of "Bài được phát" is being tried. */
  trying: boolean;
  song: Song | null;
  /** The song can be heard. While it loads or waits for a tap it cannot. */
  playing: boolean;
}

const KEY = "cuppo-music";
const NEXT = "next";
const NONE: Music = { session: null, held: false, trying: false, song: null, playing: false };
/** Wait before the next song when one cannot be loaded, for example offline. */
const RETRY_MS = 5000;
/** A song takes this long to come up, and the last one as long to go down before the bell. */
const FADE_S = 5;

let music: Music | undefined;
const listeners = new Set<() => void>();

/** Loading the page again goes on with the same session and song. */
function restore(): Music {
  try {
    const [session, song] = (sessionStorage.getItem(KEY) ?? "").split(" ");
    return { ...NONE, session: session || null, song: SONGS.find((s) => s.id === song) ?? null };
  } catch {
    return NONE; // Storage is blocked: after a reload the music has to be turned on again.
  }
}

export const readMusic = (): Music => (music ??= restore());
export const readNoMusic = (): Music => NONE;

export function subscribeMusic(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function set(change: Partial<Music>) {
  const old = readMusic();
  if (Object.entries(change).every(([key, value]) => old[key as keyof Music] === value)) return;
  music = { ...old, ...change };
  try {
    sessionStorage.setItem(KEY, `${music.session ?? ""} ${music.song?.id ?? ""}`);
  } catch {
    // As in `restore`.
  }
  listeners.forEach((l) => l());
}

const VOLUME_KEY = "cuppo-volume";
/** Where the slider of this device stands, 0 to 1. */
let level: number | undefined;

export function readVolume(): number {
  if (level !== undefined) return level;
  level = 1;
  try {
    const kept = Number(localStorage.getItem(VOLUME_KEY) ?? 1);
    if (kept >= 0 && kept <= 1) level = kept;
  } catch {
    // Storage is blocked: full volume until the slider is moved.
  }
  return level;
}

/** What the slider makes of a song. Squared, as in `loudness`. */
export const chosenVolume = () => readVolume() ** 2;

export function setVolume(to: number) {
  level = Math.min(1, Math.max(0, to));
  try {
    localStorage.setItem(VOLUME_KEY, String(level));
  } catch {
    // As in `readVolume`.
  }
  if (audio) fade(audio);
  listeners.forEach((l) => l());
}

/** iPhones and iPads leave the volume to their buttons: there it stays 1, whatever is set. */
export function canSetVolume(): boolean {
  const probe = new Audio();
  probe.volume = 0.5;
  return probe.volume === 0.5;
}

function fade(el: HTMLAudioElement) {
  el.volume = chosenVolume() * loudness(el.currentTime, (end - Date.now()) / 1000);
}

let audio: HTMLAudioElement | undefined;
let wanted = false;
/** When the session ends, on this device's clock. */
let end = Infinity;
let skipped: readonly SongId[] = [];
let queue: SongId[] = [];
let retry: ReturnType<typeof setTimeout> | undefined;
let stopWaiting: (() => void) | undefined;

/**
 * Every song once, in random order; `winter`: those of the winter before the others. The one that has just ended is not
 * the first.
 */
export function songRound(songs: readonly Song[], winter: boolean, ended?: SongId): SongId[] {
  const round = songs.map((song) => ({ song, at: Math.random() - (winter && "winter" in song ? 1 : 0) }));
  const ids = round.sort((a, b) => a.at - b.at).map(({ song }) => song.id);
  if (ids.length > 1 && ids[0] === ended) ids.push(ids.shift()!);
  return ids;
}

function nextSong(): Song {
  const played = SONGS.filter((s) => !skipped.includes(s.id));
  const list: readonly Song[] = played.length ? played : SONGS;
  queue = queue.filter((id) => list.some((s) => s.id === id));
  if (!queue.length) {
    queue = songRound(list, isChristmas(document.documentElement.dataset.palette as Palette), readMusic().song?.id);
  }
  const id = queue.shift();
  return list.find((s) => s.id === id)!;
}

/** The volume of a song that has played for `since` seconds, with `left` seconds to the end of the session. */
export function loudness(since: number, left: number): number {
  const part = Math.min(1, Math.max(0, Math.min(since, left) / FADE_S));
  return part * part; // The ear hears this as an even rise.
}

function player(): HTMLAudioElement {
  if (audio) return audio;
  const el = (audio = new Audio());
  el.addEventListener("playing", () => set({ playing: true }));
  el.addEventListener("waiting", () => set({ playing: false }));
  el.addEventListener("ended", () => wanted && play(nextSong()));
  // About four times a second, also behind other tabs. iPhones ignore it: there only the buttons set the volume.
  el.addEventListener("timeupdate", () => fade(el));
  el.addEventListener("pause", () => {
    set({ playing: false });
    // Not by this app: a call, another app with sound, the button of the headphones.
    if (wanted && !el.ended) holdMusic();
  });
  el.addEventListener("error", () => {
    set({ playing: false });
    clearTimeout(retry);
    retry = setTimeout(() => wanted && play(nextSong()), RETRY_MS);
  });
  return el;
}

function showOnDevice(song: Song) {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: song.title,
    artist: song.by,
    album: APP_NAME,
    artwork: [{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }],
  });
  navigator.mediaSession.setActionHandler("pause", () => audio?.pause());
  navigator.mediaSession.setActionHandler("play", () => {
    if (!readMusic().held) return; // The session itself is paused.
    set({ held: false });
    playMusic(skipped);
  });
}

function play(song: Song | null) {
  clearTimeout(retry);
  const el = player();
  const next = song ?? nextSong();
  const url = songUrl(next.id);
  // Not to go on with a song: it would begin from its start.
  if (!song || !el.src.endsWith(url) || el.error || el.ended) {
    el.src = url;
    el.volume = 0;
  }
  set({ song: next });
  showOnDevice(next);
  el.play().then(
    () => stopWaiting?.(),
    (error: DOMException) => {
      // The page was loaded again and nothing has been tapped since. Other errors come as events.
      if (error.name !== "NotAllowedError" || stopWaiting) return;
      const stop = onEveryTap(() => (wanted ? play(readMusic().song) : stopWaiting?.()));
      stopWaiting = () => {
        stop();
        stopWaiting = undefined;
      };
    },
  );
}

/** Goes on with the song, or starts one. The browser may ask for a tap first. */
export function playMusic(without: readonly SongId[], until = Infinity) {
  skipped = without;
  end = until;
  if (wanted && !player().paused) return;
  wanted = true;
  play(readMusic().song);
}

export function pauseMusic() {
  wanted = false;
  clearTimeout(retry);
  audio?.pause();
}

/** The session is over: the next one begins with another song. */
export function stopMusic() {
  pauseMusic();
  if (audio && "mediaSession" in navigator) navigator.mediaSession.metadata = null;
  set({ song: null, playing: false });
}

/** Turns the music off here until someone taps for it again. */
export function holdMusic() {
  pauseMusic();
  set({ held: true, playing: false });
}

/**
 * The music of this session (null: of the one that is being started) belongs here. To be called in the tap;
 * with `without`, the songs to leave out, it also starts to play in it.
 */
export function musicHere(session: string | null, without: readonly SongId[] | null) {
  set({ session: session ?? NEXT, held: false });
  if (without) playMusic(without);
}

/** After a session with its music here, the next one starts by itself: it has its music here too. */
export function musicGoesOn(ended: string) {
  if (readMusic().session === ended) set({ session: NEXT });
}

/** The session could not be started. */
export function musicNotHere() {
  if (readMusic().session !== NEXT) return;
  stopMusic();
  set({ session: null });
}

/** The session that was being started has got its id. */
export function musicFor(session: string) {
  if (readMusic().session === NEXT) set({ session });
}

export const isMusicHere = (m: Music, session: string) => m.session === NEXT || m.session === session;

/** While a song is tried in Settings, the music of the session waits. */
export const tryingSong = (trying: boolean) => set({ trying });
