import { expect, it } from "vitest";
import { LANGUAGE_KEYS } from "@/i18n/languages";
import { textsOf } from "@/i18n/texts";
import { partnerMessage, type PartnerNotice } from "./partner-message";

const [vi, en, de] = await Promise.all(LANGUAGE_KEYS.map(textsOf));

const notice = (what: PartnerNotice["what"], session_type: PartnerNotice["session_type"] = "focus", duration_minutes = 50): PartnerNotice => ({
  what,
  partner_id: "b",
  session_type,
  duration_minutes,
});
const lines = (t: typeof vi, it: PartnerNotice) => {
  const { title, body } = partnerMessage(t, it, "Minh");
  return [title, body];
};

it("says who asks, what for and for how long", () => {
  expect(lines(vi, notice("asked"))).toEqual(["Minh rủ bạn học cùng", "Pomodoro · 50 phút"]);
  expect(lines(en, notice("asked"))).toEqual(["Minh invites you to focus together", "Pomodoro · 50 min"]);
  expect(lines(de, notice("asked", "custom", 45))).toEqual(["Minh lädt dich zu einer Fokusphase ein", "Eigene · 45 Min."]);
});

it("says that the partner has come, or has started the next one", () => {
  expect(lines(vi, notice("joined"))).toEqual(["Minh đã vào học cùng", "Pomodoro · 50 phút"]);
  expect(lines(vi, notice("next", "short_break", 10))).toEqual(["Minh đã bấm tiếp cho cả hai", "Nghỉ ngắn · 10 phút"]);
});

it("opens the timer, and is heard although it takes the place of the one before", () => {
  const all = (["asked", "joined", "next"] as const).map((what) => partnerMessage(vi, notice(what), "Minh"));
  expect(all.every(({ url, renotify }) => url === "/timer" && renotify)).toBe(true);
  expect(new Set(all.map(({ tag }) => tag)).size).toBe(1);
});
