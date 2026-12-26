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
      className="flex w-full max-w-[520px] items-center gap-2.5 rounded-[10px] border border-hairline bg-surface px-3 py-2.5 text-left text-[13px] hover:bg-track"
    >
      <span className="grid size-8 flex-none place-items-center rounded-full bg-highlight">
        <Icon name="people" size={17} />
      </span>
      <span className="flex-1">
        <b className="block">{t.couple.inviteTitle}</b>
        <span className="block text-[12px] text-ink-muted">{t.couple.inviteWords}</span>
      </span>
      <Icon name="chevron" size={16} />
    </button>
  );
}
