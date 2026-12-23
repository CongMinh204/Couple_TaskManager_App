import { describe, expect, it } from "vitest";
import type { SessionType, TimerSessionDto, TimerStateDto } from "@/server/dtos/timer";
import {
  applyCommand,
  countdownText,
  cyclePosition,
  focusDone,
  focusTotals,
  groupSessions,
  hoursMinutes,
  lapExtremes,
  nextType,
  periodRange,
  startedOn,
  stopwatchText,
  taskToContinue,
  timeLeft,
} from "./timer";

const TZ = "Asia/Saigon"; // UTC+7
function session(type: SessionType, startedAt: string, minutes = 25): TimerSessionDto {
  const start = Date.parse(startedAt);
  return {
    id: startedAt,
    type,
    minutes,
    startedAt: new Date(start).toISOString(),
    endsAt: new Date(start + minutes * 60_000).toISOString(),
    pausedAt: null,
    status: "completed",
    task: null,
  };
}

describe("timeLeft", () => {
  const s = session("focus", "2026-12-12T13:00:00+07:00");
  it("is the planned end minus now (BR-24)", () => {
    expect(countdownText(timeLeft(s, Date.parse("2026-12-12T13:00:00+07:00")))).toBe("25:00");
    expect(countdownText(timeLeft(s, Date.parse("2026-12-12T13:07:56+07:00")))).toBe("17:04");
    expect(timeLeft(s, Date.parse("2026-12-12T14:00:00+07:00"))).toBe(0);
  });
  it("stands still while paused", () => {
    const paused = { ...s, pausedAt: "2026-12-12T06:10:00.000Z" };
    expect(countdownText(timeLeft(paused, Date.parse("2026-12-12T18:00:00+07:00")))).toBe("15:00");
  });
});

describe("texts", () => {
  it("shows a started second and long sessions in minutes", () => {
    expect(countdownText(59_400)).toBe("01:00");
    expect(countdownText(0)).toBe("00:00");
    expect(countdownText(180 * 60_000)).toBe("180:00");
  });
  it("splits the stopwatch time", () => {
    expect(stopwatchText(207_459)).toEqual(["03:27", ".45"]);
    expect(stopwatchText(0)).toEqual(["00:00", ".00"]);
  });
  it("writes hours and minutes", () => {
    expect([hoursMinutes(50), hoursMinutes(135)]).toEqual(["0g 50p", "2g 15p"]);
  });
});

describe("lapExtremes", () => {
  it("marks the fastest and slowest lap once there are two", () => {
    expect(lapExtremes([62_100, 58_750, 69_300])).toEqual({ fastest: 1, slowest: 2 });
    expect(lapExtremes([62_100])).toEqual({ fastest: -1, slowest: -1 });
  });
});

describe("cycle (BR-25)", () => {
  const list = (...types: SessionType[]) => types.map((t, i) => session(t, `2026-12-12T1${i}:00:00+07:00`)).reverse();
  it("counts focus sessions since the last long break", () => {
    expect(focusDone([])).toBe(0);
    expect(focusDone(list("focus", "short_break", "custom", "short_break"))).toBe(2);
    expect(focusDone(list("focus", "focus", "long_break", "focus"))).toBe(1);
  });
  it("names the session that runs, or the one a break follows", () => {
    expect(cyclePosition("focus", 1)).toBe(2);
    expect(cyclePosition("short_break", 1)).toBe(1);
    expect(cyclePosition("long_break", 4)).toBe(4);
    expect(cyclePosition("focus", 4)).toBe(1);
    expect(cyclePosition("short_break", 0)).toBe(1);
  });
  it("proposes a long break after every fourth focus session", () => {
    expect(nextType("focus", 1)).toBe("short_break");
    expect(nextType("focus", 4)).toBe("long_break");
    expect(nextType("custom", 8)).toBe("long_break");
    expect(nextType("long_break", 0)).toBe("focus");
  });
  it("proposes a short break after a session that ran past midnight", () => {
    expect(nextType("focus", 0)).toBe("short_break");
  });
  it("goes on with the last focus task while it is not done", () => {
    const task = { id: "t", title: "Ôn tập", isDone: false };
    const [rest, focus] = list("focus", "short_break");
    expect(taskToContinue([rest, { ...focus, task }])).toEqual(task);
    expect(taskToContinue([rest, { ...focus, task: { ...task, isDone: true } }])).toBeNull();
    expect(taskToContinue([rest])).toBeNull();
  });
});

describe("applyCommand", () => {
  const at = (time: string) => Date.parse(`2026-12-12T${time}+07:00`);
  const running = { ...session("focus", "2026-12-12T13:00:00+07:00"), id: "s1", status: "running" as const };
  const state: TimerStateDto = { session: running, recent: [], now: running.startedAt };
  it("starts a session at its full length", () => {
    const next = applyCommand({ ...state, session: null }, { action: "start", type: "custom", minutes: 40, task: null }, at("13:00:00"));
    expect(next.session).toMatchObject({ type: "custom", status: "running", pausedAt: null, task: null });
    expect(timeLeft(next.session!, at("13:00:00"))).toBe(40 * 60_000);
  });
  it("keeps the time left over a pause", () => {
    const paused = applyCommand(state, { action: "pause", id: "s1" }, at("13:10:00"));
    expect(timeLeft(paused.session!, at("13:30:00"))).toBe(15 * 60_000);
    const resumed = applyCommand(paused, { action: "resume", id: "s1" }, at("13:30:00"));
    expect(resumed.session!.pausedAt).toBeNull();
    expect(timeLeft(resumed.session!, at("13:31:00"))).toBe(14 * 60_000);
  });
  it("saves a completed session, but not a stopped one", () => {
    expect(applyCommand(state, { action: "stop", id: "s1" }, at("13:10:00"))).toMatchObject({ session: null, recent: [] });
    const done = applyCommand(state, { action: "complete", id: "s1" }, at("13:25:00"));
    expect(done.session).toBeNull();
    expect(done.recent.map((s) => [s.id, s.status])).toEqual([["s1", "completed"]]);
  });
  it("leaves another session alone", () => {
    expect(applyCommand(state, { action: "stop", id: "other" }, at("13:10:00"))).toBe(state);
  });
});

describe("history", () => {
  const sessions = [
    session("focus", "2026-12-12T09:35:00+07:00"),
    session("short_break", "2026-12-12T09:30:00+07:00", 5),
    session("custom", "2026-12-12T00:10:00+07:00", 45), // still the 11th in UTC
    session("focus", "2026-12-11T23:50:00+07:00"),
    session("focus", "2026-11-29T08:00:00+07:00"),
  ];
  it("groups by the viewer's days", () => {
    const groups = groupSessions(sessions, "day", 1, TZ);
    expect(groups.map((g) => [g.from, g.sessions.length])).toEqual([["2026-12-12", 3], ["2026-12-11", 1], ["2026-11-29", 1]]);
    expect(startedOn(sessions, "2026-12-12", TZ)).toHaveLength(3);
  });
  it("groups by week and month", () => {
    expect(groupSessions(sessions, "week", 1, TZ).map((g) => [g.from, g.to, g.sessions.length])).toEqual([
      ["2026-12-07", "2026-12-13", 4],
      ["2026-11-23", "2026-11-29", 1],
    ]);
    expect(groupSessions(sessions, "month", 1, TZ).map((g) => [g.from, g.sessions.length])).toEqual([["2026-12-01", 4], ["2026-11-01", 1]]);
  });
  it("finds earlier periods", () => {
    expect(periodRange("day", "2026-12-12", 1, 13)).toEqual({ from: "2026-11-29", to: "2026-11-29" });
    expect(periodRange("month", "2026-12-31", 1, 1)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
  });
  it("leaves breaks out of the totals", () => {
    expect(focusTotals(sessions.slice(0, 3))).toEqual({ minutes: 70, count: 2 });
  });
});
