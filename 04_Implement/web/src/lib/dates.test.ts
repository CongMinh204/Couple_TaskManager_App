import { describe, expect, it } from "vitest";
import { startOfDay } from "./dates";

describe("startOfDay", () => {
  const at = (date: string, zone: string) => startOfDay(date, zone).toISOString();
  it("is midnight on the clocks of the time zone", () => {
    expect(at("2026-12-11", "Asia/Saigon")).toBe("2026-12-10T17:00:00.000Z");
    expect(at("2026-12-11", "UTC")).toBe("2026-12-11T00:00:00.000Z");
    expect(at("2026-12-11", "America/Los_Angeles")).toBe("2026-12-11T08:00:00.000Z");
    expect(at("2026-12-11", "Asia/Kolkata")).toBe("2026-12-10T18:30:00.000Z");
  });
  it("knows the days on which the clocks change", () => {
    // New York: 02:00 on 8 March becomes 03:00, and 02:00 on 1 November 01:00.
    expect(at("2026-03-08", "America/New_York")).toBe("2026-03-08T05:00:00.000Z");
    expect(at("2026-03-09", "America/New_York")).toBe("2026-03-09T04:00:00.000Z");
    expect(at("2026-11-01", "America/New_York")).toBe("2026-11-01T04:00:00.000Z");
    expect(at("2026-11-02", "America/New_York")).toBe("2026-11-02T05:00:00.000Z");
    // Beirut has no midnight on 29 March: 00:00 becomes 01:00.
    expect(at("2026-03-29", "Asia/Beirut")).toBe("2026-03-28T22:00:00.000Z");
  });
});
