import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SessionType, TaskRefDto, TimerSessionDto } from "@/server/dtos/timer";
import { TodayPanel } from "./today-panel";

const task = (id: string, title: string): TaskRefDto => ({ id, title, priority: "high", seriesId: null, isDone: false });

function session(type: SessionType, clock: string, minutes: number, of: TaskRefDto | null = null): TimerSessionDto {
  const start = Date.parse(`2026-12-12T${clock}:00+07:00`);
  return {
    id: clock,
    type,
    minutes,
    startedAt: new Date(start).toISOString(),
    endsAt: new Date(start + minutes * 60_000).toISOString(),
    pausedAt: null,
    status: "completed",
    task: of,
  };
}

/** What can be read, with a line between the elements. */
const text = (sessions: TimerSessionDto[]) =>
  renderToStaticMarkup(<TodayPanel sessions={sessions} timeZone="Asia/Saigon" />)
    .replace(/<[^>]+>/g, "|")
    .replace(/\|+/g, "|");

describe("TodayPanel", () => {
  it("has the sessions in one half and the time of each task in the other", () => {
    const sdd = task("a", "Ôn tập SDD");
    const shown = text([
      session("short_break", "10:15", 5),
      session("focus", "09:50", 25, sdd),
      session("focus", "09:05", 25, sdd),
      session("custom", "08:00", 30),
    ]);
    expect(shown).toContain("|Nghỉ ngắn|10:15|5 phút|");
    expect(shown).toContain("|Ôn tập SDD|Pomodoro · 09:50|25 phút|");
    expect(shown).toContain("|(Không gắn việc)|Tùy chỉnh · 08:00|30 phút|");
    expect(shown).toContain("|1g 20p|tập trung hôm nay · 3 phiên · TB 27p mỗi phiên|");
    expect(shown).toContain("|Ôn tập SDD|50 phút|63%|Cao|2 phiên|");
    expect(shown).toContain("|Không gắn việc|30 phút|37%|1 phiên|");
  });
  it("has no average before the first focus session", () => {
    expect(text([session("short_break", "10:15", 5)])).toContain("|0g 0p|tập trung hôm nay · 0 phiên|");
  });
  it("is one frame on a day without sessions", () => {
    expect(text([])).toBe("|Hôm nay|0g 0p · 0 phiên|Chưa có phiên nào hôm nay|");
  });
});
