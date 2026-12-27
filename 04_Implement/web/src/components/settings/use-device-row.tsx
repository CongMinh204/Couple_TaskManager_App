"use client";

import { iphoneSteps, Key, Steps, type Step } from "@/components/ui/phone-steps";
import { Switch, SwitchMark } from "@/components/ui/switch";
import { deviceProblem, useDevice } from "@/hooks/use-device";
import { useTexts } from "@/i18n/use-texts";
import type { Texts } from "@/i18n/vi";
import type { DeviceState } from "@/lib/device";
import type { SettingRow } from "./setting-row";

/** Why this device gets no reminders, and what to do about it. */
function troubleOf(t: Texts, state: DeviceState | undefined): { words: string; steps?: Step[]; end?: string } | undefined {
  const { iphone, phone, browser, impossible } = t.reminders;
  switch (state) {
    case "browser-of-iphone":
      return { words: iphone.words, steps: iphoneSteps(t), end: iphone.end };
    case "blocked-by-phone":
      return {
        words: phone.words,
        steps: [
          { words: phone.open, keys: <Key icon="phoneSettings" /> },
          { words: phone.choose, keys: <Key icon="bell" size={20} /> },
          { words: phone.allow, keys: <SwitchMark small checked /> },
        ],
        end: phone.end,
      };
    case "blocked-by-browser":
      return {
        words: browser.words,
        steps: [
          { words: browser.open, keys: <Key icon="siteSettings" size={20} /> },
          { words: browser.allow, keys: <SwitchMark small checked /> },
        ],
        end: browser.end,
      };
    case "impossible":
      return { words: impossible };
  }
}

/** The row of Settings that turns the reminders on for the phone or computer in front of the person (UC-18). */
export function useDeviceRow(say: (text: string) => void): SettingRow {
  const t = useTexts();
  const { state, changingTo, change } = useDevice();
  const trouble = troubleOf(t, state);
  return {
    title: t.reminders.device,
    offline: true,
    detail: trouble?.words ?? t.reminders.words,
    words: t.settings.alsoFoundBy.reminders,
    end: (
      <Switch
        small
        label={t.reminders.device}
        checked={changingTo ?? state === "on"}
        disabled={!state || !!trouble || changingTo !== undefined}
        onChange={(on) => change(on, () => say(deviceProblem(t)))}
      />
    ),
    under: trouble?.steps && (
      <div className="rounded-[14px] border border-hairline bg-surface p-3.5">
        <Steps steps={trouble.steps} />
        <p className="mt-3 border-t border-hairline pt-3 text-[13px] text-ink-muted">{trouble.end}</p>
      </div>
    ),
  };
}
