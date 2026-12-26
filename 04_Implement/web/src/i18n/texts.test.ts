import { isValidElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { LANGUAGE_KEYS } from "./languages";
import { textsOf } from "./texts";
import type { Texts } from "./vi";

const [vi, en, de] = await Promise.all(LANGUAGE_KEYS.map(textsOf));

describe("dates", () => {
  const said = ({ dates }: Texts) => [
    dates.dayMonth("2026-12-10"),
    dates.short("2026-12-10", true),
    dates.long("2026-12-12"),
    dates.underTitle("2026-12-12"),
    dates.long("2026-12-12", true),
    dates.numeric("2026-12-09"),
    dates.month("2026-12-01"),
    dates.range("2026-12-07", "2026-12-13"),
    dates.range("2026-11-30", "2026-12-06"),
  ];

  it("are written the Vietnamese way", () =>
    expect(said(vi)).toEqual([
      "10/12",
      "T5, 10/12/26",
      "Thứ Bảy, 12 tháng 12",
      "Thứ Bảy, 12 tháng 12",
      "Thứ Bảy, 12 tháng 12, 2026",
      "09/12/2026",
      "Tháng 12, 2026",
      "7 – 13 tháng 12, 2026",
      "30 tháng 11 – 6 tháng 12, 2026",
    ]));

  it("are written the British way", () =>
    expect(said(en)).toEqual([
      "10/12",
      "Thu, 10/12/26",
      "Saturday, 12 December",
      "Sat, 12 December",
      "Saturday, 12 December 2026",
      "09/12/2026",
      "December 2026",
      "7 – 13 December 2026",
      "30 November – 6 December 2026",
    ]));

  it("are written the German way", () =>
    expect(said(de)).toEqual([
      "10.12.",
      "Do., 10.12.26",
      "Samstag, 12. Dezember",
      "Sa., 12. Dezember",
      "Samstag, 12. Dezember 2026",
      "09.12.2026",
      "Dezember 2026",
      "7. – 13. Dezember 2026",
      "30. November – 6. Dezember 2026",
    ]));
});

it("has another word for one than for more, where a language has", () => {
  const said = ({ tasks, dates, timer }: Texts) => [1, 2].flatMap((n) => [tasks.count(n), dates.days(n), timer.sessions(n)]);
  expect(said(vi)).toEqual(["1 việc", "1 ngày", "1 phiên", "2 việc", "2 ngày", "2 phiên"]);
  expect(said(en)).toEqual(["1 task", "1 day", "1 session", "2 tasks", "2 days", "2 sessions"]);
  expect(said(de)).toEqual(["1 Aufgabe", "1 Tag", "1 Phase", "2 Aufgaben", "2 Tage", "2 Phasen"]);
});

/** Every text that is there without anything put into it. */
function written(it: unknown): string[] {
  if (typeof it === "string") return [it];
  if (isValidElement<{ children?: ReactNode }>(it)) return written(it.props.children);
  return it && typeof it === "object" ? Object.values(it).flatMap(written) : [];
}

it.each([en, de])("has no Vietnamese left in $language", (texts) => {
  // The words that find a setting are those of every language.
  const { alsoFoundBy, ...settings } = texts.settings;
  const all = written({ ...texts, settings }).map((text) => text.replaceAll("Cúp pồ", ""));
  expect(all.length).toBeGreaterThan(500);
  expect(all.filter((text) => /[ăâđêôơưạảãằắặẳẵầấậẩẫẹẻẽềếệểễịỉĩọỏõồốộổỗờớợởỡụủũừứựửữỳỵỷỹ]/i.test(text))).toEqual([]);
  expect(alsoFoundBy.language).toBe(vi.settings.alsoFoundBy.language);
});
