import type { EndBell } from "@/shared/settings-schema";

/** Notes of the bells for the end of a session (UC-22): pitch in Hz, start and length in seconds. */
const BELLS: Record<Exclude<EndBell, "off">, [pitch: number, start: number, length: number][]> = {
  single: [[528, 0, 3]],
  two_notes: [[523.25, 0, 1.8], [783.99, 0.35, 2.6]],
  wind_chime: [[1046.5, 0, 1.6], [1318.5, 0.18, 1.6], [1568, 0.36, 1.8], [2093, 0.6, 2.2]],
};
/** What makes a note sound like metal: higher tones that are softer and fade sooner. */
const OVERTONES = [[1, 0.22], [2.76, 0.05], [5.4, 0.02]];

let audio: AudioContext | undefined;

/** Browsers let a page make sounds only after a tap: to be called while the user taps something. */
export function unlockEndSound(): Promise<void> {
  audio ??= new AudioContext();
  return audio.resume();
}

export function playEndSound(bell: EndBell) {
  if (bell === "off" || audio?.state !== "running") return;
  for (const [pitch, start, length] of BELLS[bell]) {
    const at = audio.currentTime + 0.05 + start;
    for (const [ratio, volume] of OVERTONES) {
      const tone = audio.createOscillator();
      const level = audio.createGain();
      tone.frequency.value = pitch * ratio;
      level.gain.setValueAtTime(0.0001, at);
      level.gain.exponentialRampToValueAtTime(volume, at + 0.01);
      level.gain.exponentialRampToValueAtTime(0.0001, at + length / Math.sqrt(ratio));
      tone.connect(level).connect(audio.destination);
      tone.start(at);
      tone.stop(at + length);
    }
  }
}
