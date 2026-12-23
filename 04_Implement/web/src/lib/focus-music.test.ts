import { describe, expect, it } from "vitest";
import { loudness } from "./focus-music";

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
