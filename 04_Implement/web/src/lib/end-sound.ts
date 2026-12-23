/** Three beeps for the end of a session (BR-24). Browsers only play them after a tap on the page. */
let audio: AudioContext | undefined;

/** To be called while the user taps something. */
export function unlockEndSound() {
  audio ??= new AudioContext();
  void audio.resume();
}

export function playEndSound() {
  if (audio?.state !== "running") return;
  for (const start of [0, 0.3, 0.6]) {
    const at = audio.currentTime + start;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = 880;
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.25);
  }
}
