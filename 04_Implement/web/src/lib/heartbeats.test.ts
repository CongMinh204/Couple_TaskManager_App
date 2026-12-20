import { describe, expect, it } from "vitest";
import { summarizeHeartbeats } from "./heartbeats";

const t = (iso: string) => new Date(iso);

describe("summarizeHeartbeats", () => {
  it("reports no gap when beats are one minute apart", () => {
    const beats = [t("2026-12-20T10:00:00Z"), t("2026-12-20T10:01:00Z"), t("2026-12-20T10:02:00Z")];
    const s = summarizeHeartbeats(beats, t("2026-12-20T10:02:30Z"));
    expect(s.total).toBe(3);
    expect(s.gaps).toEqual([]);
  });

  it("reports a gap longer than 3 minutes, including the time since the last beat", () => {
    const beats = [t("2026-12-20T10:00:00Z"), t("2026-12-20T10:10:00Z")];
    const s = summarizeHeartbeats(beats, t("2026-12-20T10:20:00Z"));
    expect(s.gaps.map((g) => g.minutes)).toEqual([10, 10]);
  });

  it("counts only the last 24 hours in last24h", () => {
    const beats = [t("2026-12-18T10:00:00Z"), t("2026-12-20T09:00:00Z")];
    const s = summarizeHeartbeats(beats, t("2026-12-20T10:00:00Z"));
    expect(s.last24h).toBe(1);
  });

  it("handles no beats", () => {
    const s = summarizeHeartbeats([], t("2026-12-20T10:00:00Z"));
    expect(s).toEqual({ total: 0, last24h: 0, first: null, last: null, gaps: [] });
  });
});
