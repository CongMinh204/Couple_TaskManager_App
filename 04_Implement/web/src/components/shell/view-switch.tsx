"use client";

import { useRef } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Note } from "@/components/ui/note";
import { PICKED } from "@/components/ui/pill-switch";
import { useSession } from "@/hooks/use-account";
import { useSlidingPill } from "@/hooks/use-motion";
import { setViewing, useViewing } from "@/hooks/use-viewing";
import { PairingHint } from "@/app/(main)/tasks/pairing-hint";
import { useTexts } from "@/i18n/use-texts";

/**
 * SC-02 field 2: "Của tôi" / "Của (tên người ấy)". `compact` is the one of the week boards, which
 * sits in the title row on computers. Nothing is shown without a partner: see `ViewNote`.
 */
export function ViewPill({ compact = false }: { compact?: boolean }) {
  const t = useTexts();
  const me = useSession().data;
  const { viewing, partner } = useViewing();
  const group = useRef<HTMLDivElement>(null);
  useSlidingPill(group, viewing);
  if (!me || !partner) return null;
  const btn = `relative flex h-8 min-w-0 flex-1 items-center justify-center gap-2 px-3 text-sm ${PICKED} ${compact ? "min-[880px]:flex-initial" : ""}`;
  return (
    <div
      ref={group}
      role="group"
      aria-label={t.couple.whose}
      className={`relative isolate flex min-w-0 rounded-lg bg-track p-1 min-[880px]:max-w-[424px] ${compact ? "min-[880px]:inline-flex" : ""}`}
    >
      <button type="button" className={btn} aria-pressed={viewing === "me"} onClick={() => setViewing("me")}>
        <Avatar name={me.displayName} src={me.avatarUrl} size={20} />
        <span className="whitespace-nowrap">{t.couple.mine}</span>
      </button>
      <button
        type="button"
        className={btn}
        aria-pressed={viewing === "partner"}
        title={partner.displayName}
        onClick={() => setViewing("partner")}
      >
        <Avatar name={partner.ownName} src={partner.avatarUrl} size={20} partner />
        <span className="truncate">{t.couple.theirs(partner.displayName)}</span>
      </button>
    </div>
  );
}

/**
 * The pairing hint while there is no partner (BR-42), or the "view only" note on the partner's data. `days`: the
 * screen has days instead of times, and these stay in the zone of the partner (BR-28).
 */
export function ViewNote({ days = false }: { days?: boolean }) {
  const t = useTexts();
  const me = useSession().data;
  const { viewing, partner } = useViewing();
  if (!me) return null;
  if (!partner) return <PairingHint />;
  if (viewing === "me") return null;
  return (
    <Note icon="eye" className={days ? "min-[880px]:max-w-[424px]" : "max-w-[544px]"}>
      {days ? t.couple.readOnlyDays(partner.displayName) : t.couple.readOnly}
    </Note>
  );
}

/** The switch with its note underneath, as on most tabs. */
export function ViewSwitch() {
  return (
    <div className="flex flex-col gap-4 empty:hidden">
      <ViewPill />
      <ViewNote />
    </div>
  );
}
