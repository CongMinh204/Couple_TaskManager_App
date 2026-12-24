import { describe, expect, it } from "vitest";
import type { HistorySessionDto, HistoryTaskDto } from "@/server/dtos/timer";
import { byDay, focusShares, minutesOf, NO_TASK, PRIVATE, wholePercents } from "./focus-history";

const task = (id: string, seriesId: string | null = null): HistoryTaskDto => ({
  id,
  title: `Việc ${id}`,
  priority: "medium",
  seriesId,
  repeat: seriesId ? "daily" : null,
});

function session(startedAt: string, minutes: number, of: HistoryTaskDto | null, isPrivate = false): HistorySessionDto {
  const start = Date.parse(startedAt);
  return {
    id: startedAt,
    type: "focus",
    minutes,
    startedAt: new Date(start).toISOString(),
    endsAt: new Date(start + minutes * 60_000).toISOString(),
    task: of,
    isPrivate,
  };
}

describe("wholePercents", () => {
  it("makes 100, as on the boards", () => {
    expect(wholePercents([100, 45, 25, 25])).toEqual([51, 23, 13, 13]);
    expect(wholePercents([250, 175, 100, 25, 50])).toEqual([42, 29, 17, 4, 8]);
    // The board of the month: 8 tasks, 3 behind "Xem thêm", and the time without a task.
    expect(wholePercents([350, 300, 225, 150, 120, 50, 45, 40, 30, 25, 20, 100])).toEqual([24, 21, 16, 10, 8, 3, 3, 3, 2, 2, 1, 7]);
  });
  it("has nothing to share out", () => {
    expect(wholePercents([])).toEqual([]);
    expect(wholePercents([0, 0])).toEqual([0, 0]);
  });
});

describe("focusShares", () => {
  it("puts the most time first, and private tasks and no task last", () => {
    const rows = focusShares([
      session("2026-12-11T16:00:00+07:00", 90, null),
      session("2026-12-11T15:00:00+07:00", 45, null, true),
      session("2026-12-11T14:00:00+07:00", 25, task("a")),
      session("2026-12-11T13:00:00+07:00", 50, task("b")),
      session("2026-12-11T12:00:00+07:00", 45, null, true),
    ]);
    expect(rows.map((r) => [r.key, r.minutes, r.sessions.length])).toEqual([
      ["b", 50, 1],
      ["a", 25, 1],
      [PRIVATE, 90, 2],
      [NO_TASK, 90, 1],
    ]);
    expect(minutesOf(rows.map((r) => ({ minutes: r.percent })))).toBe(100);
  });
  it("is one row for a task that repeats, with its latest name", () => {
    const rows = focusShares([
      session("2026-12-11T21:00:00+07:00", 25, { ...task("w2", "words"), title: "Học 20 từ" }),
      session("2026-12-10T21:00:00+07:00", 25, task("w1", "words")),
      session("2026-12-10T08:00:00+07:00", 25, task("a")),
    ]);
    expect(rows.map((r) => [r.key, r.task?.title, r.minutes])).toEqual([
      ["words", "Học 20 từ", 50],
      ["a", "Việc a", 25],
    ]);
  });
});

describe("focusShares of the timer", () => {
  it("takes the sessions of today as they are", () => {
    const { isPrivate, ...timed } = session("2026-12-11T14:00:00+07:00", 25, null);
    const today = { ...timed, pausedAt: null, status: "completed" as const, task: null };
    expect(isPrivate).toBe(false);
    expect(focusShares([today]).map((r) => [r.key, r.minutes, r.percent])).toEqual([[NO_TASK, 25, 100]]);
  });
});

describe("byDay", () => {
  it("goes by the days of the time zone", () => {
    const sessions = [
      session("2026-12-12T00:10:00+07:00", 25, null), // still the 11th in UTC
      session("2026-12-11T23:30:00+07:00", 25, null),
      session("2026-12-11T08:00:00+07:00", 25, null),
    ];
    expect(byDay(sessions, "Asia/Saigon").map((d) => [d.date, d.sessions.length])).toEqual([["2026-12-12", 1], ["2026-12-11", 2]]);
    expect(byDay(sessions, "UTC").map((d) => [d.date, d.sessions.length])).toEqual([["2026-12-11", 3]]);
  });
});
