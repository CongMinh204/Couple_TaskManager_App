import { describe, expect, it } from "vitest";
import { parseClock, shiftClock } from "./clock";

describe("parseClock", () => {
  it.each([
    ["9", "09:00"],
    ["21", "21:00"],
    ["930", "09:30"],
    ["0930", "09:30"],
    ["2359", "23:59"],
    ["9:5", "09:05"],
    ["9h30", "09:30"],
    ["09:", "09:00"],
    [" 07:07 ", "07:07"],
  ])("reads %j as %s", (text, time) => expect(parseClock(text)).toBe(time));

  it.each(["", "24", "9:60", "960", "2400", "12345", "abc", "1:2:3"])("refuses %j", (text) =>
    expect(parseClock(text)).toBeNull(),
  );
});

describe("shiftClock", () => {
  it("steps to the next round minute, up and down", () => {
    expect(shiftClock("09:00", 5)).toBe("09:05");
    expect(shiftClock("09:07", 5)).toBe("09:10");
    expect(shiftClock("09:07", -5)).toBe("09:05");
    expect(shiftClock("10:00", -5)).toBe("09:55");
  });

  it("stays on the same day", () => {
    expect(shiftClock("23:55", 5)).toBe("23:55");
    expect(shiftClock("23:59", 5)).toBe("23:59");
    expect(shiftClock("00:00", -5)).toBe("00:00");
  });
});
