import { describe, expect, it } from "vitest";
import { isLanguage, languageOfDevice } from "./languages";

describe("languageOfDevice", () => {
  it.each([
    ["vi-VN,vi;q=0.9,en-US;q=0.6,en;q=0.5", "vi"],
    ["en-US,en;q=0.9,vi;q=0.8", "en"],
    ["de-AT", "de"],
    ["DE", "de"],
    // The app has not the first one, but the second.
    ["fr-FR,fr;q=0.9,de;q=0.8,en;q=0.7", "de"],
    ["en;q=0.2, de ; q=0.7", "de"],
    ["vi;q=0,en;q=0.1", "en"],
  ])("takes the first it has out of %s", (accepted, language) => expect(languageOfDevice(accepted)).toBe(language));

  it.each(["ja", "zh-CN,zh;q=0.9", "*", "den", "nonsense;q=x"])("is English for %s", (accepted) =>
    expect(languageOfDevice(accepted)).toBe("en"),
  );

  it.each([null, ""])("is Vietnamese when nothing is said", (accepted) => expect(languageOfDevice(accepted)).toBe("vi"));
});

it("knows its languages", () => {
  expect(["vi", "en", "de"].every(isLanguage)).toBe(true);
  expect(["fr", "toString", "", undefined, null].some(isLanguage)).toBe(false);
});
