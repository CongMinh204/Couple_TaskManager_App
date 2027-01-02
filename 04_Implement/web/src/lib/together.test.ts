import { describe, expect, it } from "vitest";
import type { TimerSessionDto, TogetherDto } from "@/server/dtos/timer";
import { isFresh, lookPause } from "./together";

const NOW = Date.parse("2027-01-02T20:00:00.000Z");
const ended = (secondsAgo: number) => [{ endsAt: new Date(NOW - 1000 * secondsAgo).toISOString() } as TimerSessionDto];
const pause = (state: TogetherDto["state"] | null, { recent = [] as TimerSessionDto[], hidden = false } = {}) =>
  lookPause({ together: state && ({ state } as TogetherDto), recent }, NOW, hidden);

describe("how often an open app asks what the partner has done", () => {
  it("is often enough to count 3, 2, 1 once an invitation was accepted", () => {
    // The session begins 4.5 seconds after that.
    expect(4500 - pause("asking")).toBeGreaterThan(2000);
    expect(pause("asking", { hidden: true })).toBe(pause("asking"));
  });
  it("is seldom while there is nothing to wait for", () => {
    expect(pause(null)).toBeGreaterThanOrEqual(15_000);
    expect(pause("joined", { hidden: true })).toBeGreaterThan(pause("joined"));
  });
  it("shows soon that the partner has paused, and leaves room in the free plan for three couples", () => {
    expect(pause("joined")).toBeLessThanOrEqual(5000);
    // Six devices, each two hours a day in a session of both, and four more with the app open.
    const calls = 6 * 30 * (2 * (3_600_000 / pause("joined")) + 4 * (3_600_000 / pause(null)));
    expect(calls).toBeLessThan(450_000);
  });
  it("is often for some minutes after a session, and then less", () => {
    expect(pause("over", { recent: ended(20) })).toBeLessThanOrEqual(2000);
    expect(pause("over", { recent: ended(600) })).toBe(10_000);
    expect(pause("over")).toBe(10_000);
  });
});

it("tells what has happened while the phone was locked, but not what was hours ago", () => {
  const now = new Date(NOW).toISOString();
  const news = (minutesAgo: number) => ({ now, news: { what: "left" as const, at: new Date(NOW - 60_000 * minutesAgo).toISOString() } });
  expect(isFresh(news(5))).toBe(true);
  expect(isFresh(news(180))).toBe(false);
  expect(isFresh({ now, news: null })).toBe(false);
});
