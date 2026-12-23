"use client";

import Link from "next/link";
import { useState } from "react";
import { ViewSwitch } from "@/components/shell/view-switch";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icons";
import { Toast } from "@/components/ui/toast";
import { message } from "@/constants/messages";
import { useArchiveHabit, useCheckIn, useHabits } from "@/hooks/use-habits";
import { useViewing } from "@/hooks/use-viewing";
import { isDue } from "@/lib/habits";
import { DeleteHabit } from "./delete-habit";
import { ArchivedCard, HabitCard } from "./habit-card";

const cards =
  "flex flex-col gap-3.5 empty:hidden min-[880px]:grid min-[880px]:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] min-[880px]:gap-3";

/** SC-09 Thói quen (UC-26, UC-28, UC-31, UC-32). The partner's habits are read-only. */
export function HabitListScreen() {
  const { ownerId, readOnly } = useViewing();
  const list = useHabits(ownerId);
  const checkIn = useCheckIn();
  const archive = useArchiveHabit();
  const [archiveOpen, setArchiveOpen] = useState(false);
  /** The habit to delete, while the dialog asks. */
  const [deleting, setDeleting] = useState<string>();

  const today = list.data?.today ?? "";
  const [active, archived] = [false, true].map((x) => list.data?.habits.filter((h) => h.isArchived === x) ?? []);
  const [due, others] = [true, false].map((x) => active.filter((h) => isDue(h, today) === x));
  const empty = list.data?.habits.length === 0;
  const failed = [checkIn, archive].find((change) => change.isError);

  return (
    <main className={`flex flex-1 flex-col px-[18px] pt-11 min-[880px]:px-9 min-[880px]:pt-7 min-[880px]:pb-12 ${empty ? "" : "pb-28"}`}>
      <div className="flex max-w-[1040px] flex-1 flex-col gap-3.5 min-[880px]:gap-4 wide:max-w-none">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <h1 className="text-[30px] font-bold tracking-[-0.02em] min-[880px]:leading-[1.15]">Thói quen</h1>
            {(!list.data || due.length > 0) && (
              <p className="text-[13px] text-ink-muted">
                {list.data ? `${due.filter((h) => h.isDoneToday).length}/${due.length} xong hôm nay` : "\u00a0"}
              </p>
            )}
          </div>
          {!readOnly && (
            <Link
              href="/habits/new"
              scroll={false}
              className="hidden h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-[13px] font-semibold text-paper min-[880px]:flex"
            >
              <Icon name="plus" size={16} />
              Thêm thói quen
            </Link>
          )}
        </div>
        <ViewSwitch days />
        {list.isPending && <p className="text-[14px] text-ink-muted">Đang tải…</p>}
        {list.isError && (
          <p role="alert" className="text-[14px] text-danger">
            Không tải được thói quen.
          </p>
        )}
        {empty && (
          <EmptyState icon="habits" className="flex-1 justify-center">
            Chưa có thói quen nào
            {!readOnly && (
              <Link
                href="/habits/new"
                scroll={false}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-track px-3.5 text-[13px] font-semibold text-ink"
              >
                <Icon name="plus" size={16} />
                Thêm thói quen
              </Link>
            )}
          </EmptyState>
        )}
        <ul className={cards}>
          {[...due, ...others].map((h) => (
            <HabitCard
              key={h.id}
              habit={h}
              today={today}
              onCheck={readOnly ? undefined : (delta) => checkIn.mutate({ id: h.id, date: today, delta })}
            />
          ))}
        </ul>
        {archived.length > 0 && (
          <button
            type="button"
            aria-expanded={archiveOpen}
            onClick={() => setArchiveOpen(!archiveOpen)}
            // 8px more to press on each side.
            className="relative flex items-center gap-2 self-start p-1 text-[13px] font-semibold text-ink-muted after:absolute after:-inset-2"
          >
            <Icon name="chevron" size={14} className={`flex-none transition-transform duration-200 ${archiveOpen ? "rotate-90" : ""}`} />
            Đã lưu trữ · {archived.length}
          </button>
        )}
        {archiveOpen && (
          <ul aria-label="Đã lưu trữ" className={cards}>
            {archived.map((h) => (
              <ArchivedCard
                key={h.id}
                habit={h}
                busy={archive.isPending}
                onRestore={readOnly ? undefined : () => archive.mutate({ id: h.id, archived: false })}
                onDelete={readOnly ? undefined : () => setDeleting(h.id)}
              />
            ))}
          </ul>
        )}
      </div>
      {!readOnly && (
        <Link
          href="/habits/new"
          scroll={false}
          aria-label="Thêm thói quen"
          className="fixed right-[18px] bottom-[calc(var(--tab-bar)+6px)] z-10 grid size-14 place-items-center rounded-2xl bg-ink text-paper min-[880px]:hidden"
        >
          <Icon name="plus" size={26} strokeWidth={2.2} />
        </Link>
      )}
      <DeleteHabit id={deleting} onClose={() => setDeleting(undefined)} />
      {failed && <Toast onDone={failed.reset}>{message("MSG21")}</Toast>}
    </main>
  );
}
