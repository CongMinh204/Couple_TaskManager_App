"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  holdMusic,
  isMusicHere,
  musicFor,
  musicHere,
  pauseMusic,
  playMusic,
  readMusic,
  readNoMusic,
  stopMusic,
  subscribeMusic,
} from "@/lib/focus-music";
import { isFocus } from "@/lib/timer";
import { useSettings, useUpdateSettings } from "./use-account";
import { useTimerState } from "./use-timer";

/** The music of the running focus session: whether it is on in this tab, its song, and the switch for it. */
export function useFocusMusic() {
  const session = useTimerState().data?.session ?? null;
  const settings = useSettings().data?.settings;
  const update = useUpdateSettings();
  const music = useSyncExternalStore(subscribeMusic, readMusic, readNoMusic);

  const focusing = !!session && isFocus(session.type);
  const here = focusing && isMusicHere(music, session.id);
  const on = here && !!settings?.focusMusic && !music.held;

  /** To be called in a tap. The choice is kept for the sessions to come. */
  const turn = (to: boolean, onError?: (error: unknown) => void) => {
    if (!to) holdMusic();
    else if (focusing) musicHere(session.id || null, session.pausedAt ? null : (settings?.skippedSongs ?? []));
    if (settings && settings.focusMusic !== to) update.mutate({ focusMusic: to }, { onError });
  };
  return { here, on, song: music.song, playing: music.playing, trying: music.trying, turn };
}

/** Keeps the music with the session: it plays while the session runs, and stops with it. */
export function useMusicWithSession() {
  const timer = useTimerState().data;
  const skipped = useSettings().data?.settings.skippedSongs;
  const { here, on, trying } = useFocusMusic();
  const id = timer?.session?.id;
  const end = timer?.session ? Date.parse(timer.session.endsAt) - timer.skew : undefined;
  const sounds = on && !trying && !timer?.session?.pausedAt;

  useEffect(() => {
    if (id) musicFor(id);
  }, [id]);
  // Signed out.
  useEffect(() => pauseMusic, []);
  const loaded = !!timer && !!skipped;
  useEffect(() => {
    if (!loaded) return;
    if (!here) stopMusic();
    else if (sounds) playMusic(skipped, end);
    else pauseMusic();
  }, [loaded, here, sounds, skipped, end]);
}
