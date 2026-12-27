"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { Menu } from "@/components/ui/menu";
import { Toast } from "@/components/ui/toast";
import { useArchiveHabit } from "@/hooks/use-habits";
import { useTexts } from "@/i18n/use-texts";
import type { HabitDto } from "@/server/dtos/habit";
import { DeleteHabit } from "./delete-habit";

/** SC-11 field 1 (UC-27, UC-31, UC-32): a ⋯ menu on phones, buttons on computers. */
export function HabitActions({ habit: { id, isArchived } }: { habit: HabitDto }) {
  const t = useTexts();
  const router = useRouter();
  const dots = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const archive = useArchiveHabit();

  const actions = (inMenu: boolean) => {
    const role = inMenu ? "menuitem" : undefined;
    const size = inMenu ? 18 : 16;
    const look = `flex items-center disabled:opacity-50 ${
      inMenu
        ? "h-11 w-full gap-3 rounded-lg px-3 text-[14px] font-medium hover:bg-track"
        : "h-9 flex-none gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold"
    }`;
    const filled = inMenu ? look : `${look} bg-track`;
    return (
      <>
        <Link href={`/habits/${id}/edit`} scroll={false} role={role} data-changes="" className={filled}>
          <Icon name="pencil" size={size} />
          {t.common.edit}
        </Link>
        <button
          type="button"
          role={role}
          disabled={archive.isPending}
          onClick={() => archive.mutate({ id, archived: !isArchived })}
          data-changes=""
          className={filled}
        >
          <Icon name={isArchived ? "restore" : "archive"} size={size} />
          {isArchived ? t.habits.restore : t.habits.archive}
        </button>
        {inMenu && <hr className="mx-3 my-1.5 border-hairline" />}
        <button type="button" role={role} onClick={() => setAsking(true)} data-changes="" className={`${look} text-danger`}>
          <Icon name="trash" size={size} />
          {t.habits.deleteForever}
        </button>
      </>
    );
  };

  return (
    <>
      <button
        ref={dots}
        type="button"
        aria-label={t.habits.moreOptions}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
        className="grid size-10 flex-none place-items-center rounded-lg aria-expanded:bg-track min-[880px]:hidden"
      >
        <Icon name="more" />
      </button>
      {menuOpen && (
        <Menu field={dots} label={t.habits.moreOptions} onClose={() => setMenuOpen(false)}>
          {actions(true)}
        </Menu>
      )}
      <div className="hidden flex-none gap-2 min-[880px]:flex">{actions(false)}</div>
      <DeleteHabit id={asking ? id : undefined} onClose={() => setAsking(false)} onDeleted={() => router.replace("/habits")} />
      {archive.isError && <Toast onDone={archive.reset}>{t.messages.MSG21}</Toast>}
    </>
  );
}
