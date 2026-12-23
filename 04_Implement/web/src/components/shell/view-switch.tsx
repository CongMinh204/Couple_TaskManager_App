"use client";

import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icons";
import { useSession } from "@/hooks/use-account";
import { setViewing, useViewing } from "@/hooks/use-viewing";
import { PairingHint } from "@/app/(main)/tasks/pairing-hint";

/**
 * SC-02 field 2: "Của tôi" / "Của (tên người ấy)". `compact` is the smaller pill of the week boards, which
 * sits in the title row on computers. Nothing is shown without a partner: see `ViewNote`.
 */
export function ViewPill({ compact = false }: { compact?: boolean }) {
  const me = useSession().data;
  const { viewing, partner } = useViewing();
  if (!me || !partner) return null;
  const btn = `flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] text-ink-muted aria-pressed:bg-paper aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-[0_1px_3px_color-mix(in_srgb,var(--ink)_18%,transparent)] ${
    compact ? "px-[13px] py-1.5 font-medium min-[880px]:flex-initial" : "px-2.5 py-[7px] font-semibold"
  }`;
  return (
    <div
      role="group"
      aria-label="Xem dữ liệu của"
      className={`flex min-w-0 rounded-full bg-track p-[3px] min-[880px]:max-w-[426px] ${compact ? "min-[880px]:inline-flex" : ""}`}
    >
      <button type="button" className={btn} aria-pressed={viewing === "me"} onClick={() => setViewing("me")}>
        <Avatar name={me.displayName} size={22} />
        <span className="whitespace-nowrap">Của tôi</span>
      </button>
      <button
        type="button"
        className={btn}
        aria-pressed={viewing === "partner"}
        title={partner.displayName}
        onClick={() => setViewing("partner")}
      >
        <Avatar name={partner.displayName} size={22} partner />
        <span className="truncate">Của {partner.displayName}</span>
      </button>
    </div>
  );
}

/** The pairing hint while there is no partner (BR-42), or the "view only" note on the partner's data. */
export function ViewNote() {
  const me = useSession().data;
  const { viewing, partner } = useViewing();
  if (!me) return null;
  if (!partner) return <PairingHint />;
  if (viewing === "me") return null;
  return (
    <p className="flex max-w-[520px] items-center gap-2 rounded-lg border border-dashed border-outline px-3 py-2 text-[13px] text-ink-muted">
      <Icon name="eye" size={16} /> Chỉ xem · giờ đã đổi sang múi giờ của bạn
    </p>
  );
}

/** The pill with its note underneath, as on most tabs. */
export function ViewSwitch() {
  return (
    <div className="flex flex-col gap-3.5 empty:hidden">
      <ViewPill />
      <ViewNote />
    </div>
  );
}
