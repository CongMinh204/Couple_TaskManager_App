"use client";

import { Icon } from "@/components/ui/icons";
import { useSession } from "@/hooks/use-account";
import { openSettings } from "@/hooks/use-settings-place";
import { useTexts } from "@/i18n/use-texts";

/** Shown while the user has no partner (SC-16 is reachable from here). */
export function PairingHint() {
  const t = useTexts();
  const { data } = useSession();
  if (!data || data.partner) return null;
  return (
    <button
      type="button"
      onClick={() => openSettings("pairing")}
      className="flex w-full max-w-[520px] items-center gap-3 rounded-xl border border-hairline bg-surface px-3 py-3 text-left text-sm hover:bg-track"
    >
      <span className="grid size-8 flex-none place-items-center rounded-md bg-highlight">
        <Icon name="people" />
      </span>
      <span className="flex-1">
        <b className="block font-medium">{t.couple.inviteTitle}</b>
        <span className="block text-xs text-ink-muted">{t.couple.inviteWords}</span>
      </span>
      <Icon name="chevron" size={16} />
    </button>
  );
}
