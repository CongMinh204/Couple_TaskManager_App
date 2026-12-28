import { describe, expect, it } from "vitest";
import { SONGS } from "@/constants/songs";
import { loudness, songRound } from "./focus-music";

describe("loudness", () => {
  it("brings a song up from silence in five seconds", () => {
    expect([0, 1, 2.5, 5, 90].map((since) => loudness(since, 1500))).toEqual([0, 0.04, 0.25, 1, 1].map((v) => expect.closeTo(v)));
  });

  it("is silent when the session ends, and after it", () => {
    expect([5, 2.5, 0, -3].map((left) => loudness(90, left))).toEqual([1, 0.25, 0, 0].map((v) => expect.closeTo(v)));
  });

  it("stays soft for a song that begins just before the end", () => {
    expect(loudness(2.5, 1)).toBeCloseTo(0.04);
  });

  it("is full while the end is not known", () => {
    expect(loudness(60, Infinity)).toBe(1);
  });
});

describe("songRound", () => {
  const ids = SONGS.map((s) => s.id);
  const winter = SONGS.filter((s) => "winter" in s).map((s) => s.id);
  const often = (one: () => void) => Array.from({ length: 50 }, one);

  it("has every song once", () => {
    often(() => expect(songRound(SONGS, false).sort()).toEqual([...ids].sort()));
  });

  it("begins with those of the winter at Christmas", () => {
    expect(winter).toHaveLength(6);
    often(() => {
      const round = songRound(SONGS, true);
      expect(round.slice(0, winter.length).sort()).toEqual([...winter].sort());
      expect([...round].sort()).toEqual([...ids].sort());
    });
  });

  it("does not play the song again that has just ended", () => {
    for (const ended of ids) expect(songRound(SONGS, true, ended)[0]).not.toBe(ended);
    expect(songRound([SONGS[0]], false, SONGS[0].id)).toEqual([SONGS[0].id]);
  });
});
