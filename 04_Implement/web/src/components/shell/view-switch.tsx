"use client";

import { Avatar } from "@/components/ui/avatar";
import { useSession } from "@/hooks/use-account";
import { setViewing, useViewing } from "@/hooks/use-viewing";
import { PairingHint } from "@/app/(main)/tasks/pairing-hint";

/**
 * SC-02 field 2: "Của tôi" / "Của người ấy". Without a partner the switch is hidden and the
 * pairing hint is shown instead (BR-42).
 */
export function ViewSwitch() {
  const me = useSession().data;
  const { viewing, partner } = useViewing();
  if (!me) return null;
  if (!partner) return <PairingHint />;
  const btn =
    "flex h-10 flex-1 items-center justify-center gap-2 rounded-md text-sm font-medium text-ink-muted aria-pressed:bg-paper aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-sm";
  return (
    <div className="flex flex-col gap-1.5">
      <div role="group" aria-label="Xem dữ liệu của" className="flex gap-1 rounded-lg bg-track p-1">
        <button type="button" className={btn} aria-pressed={viewing === "me"} onClick={() => setViewing("me")}>
          <Avatar name={me.displayName} size={22} /> Của tôi
        </button>
        <button type="button" className={btn} aria-pressed={viewing === "partner"} onClick={() => setViewing("partner")}>
          <Avatar name={partner.displayName} size={22} partner /> Của người ấy
        </button>
      </div>
      {viewing === "partner" && (
        <p className="px-1 text-xs text-ink-muted">Chỉ xem · giờ đã đổi sang múi giờ của bạn</p>
      )}
    </div>
  );
}
