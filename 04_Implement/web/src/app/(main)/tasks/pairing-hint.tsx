"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { useSession } from "@/hooks/use-account";

/** Shown on the Tasks tab while the user has no partner (SC-16 is reachable from here). */
export function PairingHint() {
  const { data } = useSession();
  if (!data || data.partner) return null;
  return (
    <Link
      href="/pairing"
      className="flex items-center gap-2 rounded-[10px] border border-hairline bg-surface px-3 py-2.5 text-[13px] text-ink-muted hover:bg-track"
    >
      <Icon name="people" size={16} />
      <span className="flex-1">Ghép cặp với người ấy để xem việc của nhau.</span>
      <Icon name="chevron" size={16} />
    </Link>
  );
}
