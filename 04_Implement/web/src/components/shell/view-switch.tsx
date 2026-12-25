"use client";

import { useRef } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Note } from "@/components/ui/note";
import { useSession } from "@/hooks/use-account";
import { useChange } from "@/hooks/use-motion";
import { setViewing, useViewing } from "@/hooks/use-viewing";
import { move } from "@/lib/motion";
import { PairingHint } from "@/app/(main)/tasks/pairing-hint";

/**
 * SC-02 field 2: "Của tôi" / "Của (tên người ấy)". `compact` is the smaller pill of the week boards, which
 * sits in the title row on computers. Nothing is shown without a partner: see `ViewNote`.
 */
export function ViewPill({ compact = false }: { compact?: boolean }) {
  const me = useSession().data;
  const { viewing, partner } = useViewing();
  const group = useRef<HTMLDivElement>(null);
  useChange(viewing, () => {
    if (!group.current) return;
    // The light part slides over from the other one.
    const [mine, theirs] = [...group.current.children] as HTMLElement[];
    const [now, was] = viewing === "me" ? [mine, theirs] : [theirs, mine];
    const frames = [
      { transform: `translateX(${was.offsetLeft - now.offsetLeft}px)`, width: `${was.offsetWidth}px` },
      { transform: "none", width: `${now.offsetWidth}px` },
    ];
    move(now, frames, { duration: 500, curve: "spring", pseudoElement: "::before" });
  });
  if (!me || !partner) return null;
  const btn = `relative flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] text-ink-muted transition-colors duration-200 before:absolute before:inset-y-0 before:left-0 before:-z-1 before:w-full before:rounded-full aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:before:bg-paper aria-pressed:before:shadow-[0_1px_3px_color-mix(in_srgb,var(--shade)_18%,transparent)] ${
    compact ? "px-[13px] py-1.5 font-medium min-[880px]:flex-initial" : "px-2.5 py-[7px] font-semibold"
  }`;
  return (
    <div
      ref={group}
      role="group"
      aria-label="Xem dữ liệu của"
      className={`relative isolate flex min-w-0 rounded-full bg-track p-[3px] min-[880px]:max-w-[426px] ${compact ? "min-[880px]:inline-flex" : ""}`}
    >
      <button type="button" className={btn} aria-pressed={viewing === "me"} onClick={() => setViewing("me")}>
        <Avatar name={me.displayName} src={me.avatarUrl} size={22} />
        <span className="whitespace-nowrap">Của tôi</span>
      </button>
      <button
        type="button"
        className={btn}
        aria-pressed={viewing === "partner"}
        title={partner.displayName}
        onClick={() => setViewing("partner")}
      >
        <Avatar name={partner.ownName} src={partner.avatarUrl} size={22} partner />
        <span className="truncate">Của {partner.displayName}</span>
      </button>
    </div>
  );
}

/**
 * The pairing hint while there is no partner (BR-42), or the "view only" note on the partner's data. `days`: the
 * screen has days instead of times, and these stay in the zone of the partner (BR-28).
 */
export function ViewNote({ days = false }: { days?: boolean }) {
  const me = useSession().data;
  const { viewing, partner } = useViewing();
  if (!me) return null;
  if (!partner) return <PairingHint />;
  if (viewing === "me") return null;
  return (
    <Note icon="eye" className={days ? "min-[880px]:max-w-[426px]" : "max-w-[546px]"}>
      Chỉ xem · {days ? `ngày tính theo múi giờ của ${partner.displayName}` : "giờ đã đổi sang múi giờ của bạn"}
    </Note>
  );
}

/** The pill with its note underneath, as on most tabs. */
export function ViewSwitch() {
  return (
    <div className="flex flex-col gap-3.5 empty:hidden min-[880px]:gap-4">
      <ViewPill />
      <ViewNote />
    </div>
  );
}
