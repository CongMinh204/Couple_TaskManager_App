"use client";

import { Icon } from "@/components/ui/icons";
import { useSettings } from "@/hooks/use-account";
import { deviceProblem, useDevice } from "@/hooks/use-device";
import { openSettings } from "@/hooks/use-settings-place";
import { useTexts } from "@/i18n/use-texts";

/** In a form, under a reminder that none of the person's devices would show. `alone` it is a box, else a line of one. */
export function DeviceHint({ alone = false }: { alone?: boolean }) {
  const t = useTexts();
  const isReminded = useSettings().data?.isReminded;
  const { state, changingTo, hasFailed, change } = useDevice();
  if (isReminded !== false) return null;
  return (
    <div className={`flex items-center gap-3 px-3 ${alone ? "rounded-[10px] border border-hairline bg-surface py-2" : "pb-2.5"}`}>
      <span className="grid w-5 place-items-center text-ink-muted">{alone && <Icon name="bell" />}</span>
      <span role={hasFailed ? "alert" : undefined} className={`min-w-0 flex-1 text-[13px] leading-[1.4] ${hasFailed ? "text-danger" : "text-ink-muted"}`}>
        {hasFailed ? deviceProblem(t) : t.reminders.off}
      </span>
      <button
        type="button"
        disabled={!state || changingTo !== undefined}
        // Settings says what is in the way.
        onClick={() => (state === "off" ? change(true) : openSettings("reminders"))}
        className="h-8 flex-none rounded-lg bg-track px-3 text-[13px] font-semibold disabled:opacity-50"
      >
        {t.reminders.turnOn}
      </button>
    </div>
  );
}
