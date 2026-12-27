"use client";

import Link from "next/link";
import { useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { TitleSky } from "@/components/noel/night-sky";
import { SnowCap } from "@/components/noel/ornaments";
import { ViewNote, ViewPill } from "@/components/shell/view-switch";
import { EmptyState } from "@/components/ui/empty-state";
import { Fold } from "@/components/ui/fold";
import { Icon } from "@/components/ui/icons";
import { Rolling } from "@/components/ui/rolling";
import { Toast } from "@/components/ui/toast";
import { useArchiveHabit, useCheckIn, useHabits } from "@/hooks/use-habits";
import { Turn, useCards, useLeave, useTurns, type Side } from "@/hooks/use-motion";
import { useSnowParties } from "@/hooks/use-palette";
import { useViewing } from "@/hooks/use-viewing";
import { useTexts } from "@/i18n/use-texts";
import { isDue } from "@/lib/habits";
import { burst, move } from "@/lib/motion";
import { snowParty } from "@/lib/snow-party";
import type { HabitDto } from "@/server/dtos/habit";
import { ChainDates } from "./day-chain";
import { DeleteHabit } from "./delete-habit";
import { ArchivedCard, HabitCard, habitRow } from "./habit-card";

/** The active habits of one person. They come in from `side`; when the other person is shown they leave to their own. */
function HabitCards({
  habits,
  today,
  side,
  readOnly,
  onCheck,
}: {
  habits: HabitDto[];
  today: string;
  side: Side;
  readOnly: boolean;
  onCheck: (habit: HabitDto, delta: number, card: Element) => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  const turn = useTurns();
  useCards(list, habits.map((h) => h.id), side);
  useLeave(list, `translateX(${readOnly ? 26 : -26}px)`);
  return (
    // The rows grow with the window, each up to a limit.
    <ul
      ref={list}
      style={{ "--rows": habits.length } as CSSProperties}
      className="relative flex flex-col gap-3.5 empty:hidden min-[1180px]:max-h-[calc(var(--rows)*144px-12px)] min-[1180px]:flex-1 min-[1180px]:gap-3 wide:max-h-[calc(var(--rows)*172px-12px)]"
    >
      {habits.map((h, i) => (
        <Turn key={h.id} value={turn(i)}>
          <HabitCard habit={h} today={today} onCheck={readOnly ? undefined : (delta) => onCheck(h, delta, list.current!.children[i])} />
        </Turn>
      ))}
    </ul>
  );
}

function ArchivedCards({ cards }: { cards: ComponentProps<typeof ArchivedCard>[] }) {
  const t = useTexts();
  const list = useRef<HTMLUListElement>(null);
  useCards(list, cards.map((c) => c.habit.id));
  return (
    <ul
      ref={list}
      aria-label={t.habits.archived}
      className="relative flex flex-col gap-3.5 min-[880px]:grid min-[880px]:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] min-[880px]:gap-3"
    >
      {cards.map((card) => (
        <ArchivedCard key={card.habit.id} {...card} />
      ))}
    </ul>
  );
}

/** SC-09 Thói quen (UC-26, UC-28, UC-31, UC-32). The partner's habits are read-only. */
export function HabitListScreen() {
  const t = useTexts();
  const { viewing, ownerId, readOnly } = useViewing();
  const list = useHabits(ownerId);
  const checkIn = useCheckIn();
  const archive = useArchiveHabit();
  const parties = useSnowParties();
  const [archiveOpen, setArchiveOpen] = useState(false);
  /** The habit to delete, while the dialog asks. */
  const [deleting, setDeleting] = useState<string>();
  /** The person shown first; none once the other one was. */
  const [first, setFirst] = useState<typeof viewing | undefined>(viewing);
  if (first && first !== viewing) setFirst(undefined);
  const summary = useRef<HTMLParagraphElement>(null);

  const today = list.data?.today ?? "";
  const [active, archived] = [false, true].map((x) => list.data?.habits.filter((h) => h.isArchived === x) ?? []);
  const [due, others] = [true, false].map((x) => active.filter((h) => isDue(h, today) === x));
  const empty = list.data?.habits.length === 0;
  const failed = [checkIn, archive].find((change) => change.isError);
  const doneCount = due.filter((h) => h.isDoneToday).length;

  function check(habit: HabitDto, delta: number, card: Element) {
    checkIn.mutate({ id: habit.id, date: today, delta });
    const isLast = !habit.isDoneToday && habit.todayCount + delta >= habit.dailyTarget && isDue(habit, today) && doneCount + 1 === due.length;
    if (!isLast) return;
    // The day is done: after the flame it rains paper, or much snow.
    if (parties) snowParty();
    else for (const from of [summary.current, card.querySelector("button")]) burst(from, "paper", 130, 760);
    const pop = [{ scale: 1 }, { scale: 1.18, offset: 0.4 }, { scale: 1 }];
    move(summary.current, pop, { duration: 620, delay: 700, easing: "ease-out" });
  }

  return (
    <main className={`flex flex-1 flex-col px-[18px] pt-(--top) min-[880px]:px-9 min-[880px]:py-7 ${empty ? "" : "pb-[78px]"}`}>
      <div className="relative flex flex-1 flex-col gap-3.5 min-[880px]:gap-4">
        <div className="night-top relative flex items-center gap-3">
          <TitleSky className="-inset-x-[18px]" />
          <div className="flex-1">
            <h1 className="text-[30px] font-bold tracking-[-0.02em] min-[880px]:leading-[1.15]">{t.nav.habits}</h1>
            {(!list.data || due.length > 0) && (
              <p ref={summary} className="w-fit origin-left text-[13px] text-ink-muted">
                {list.data ? (
                  t.habits.sumOfToday(<Rolling value={`${doneCount}/${due.length}`} />)
                ) : (
                  "\u00a0"
                )}
              </p>
            )}
          </div>
          {!readOnly && (
            <Link
              href="/habits/new"
              scroll={false}
              data-changes="add"
              className="relative hidden h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-[13px] font-semibold text-paper min-[880px]:flex"
            >
              <SnowCap />
              <Icon name="plus" size={16} />
              {t.habits.add}
            </Link>
          )}
        </div>
        <div className={`min-[1180px]:-mb-2 min-[1180px]:items-end min-[1180px]:border-transparent ${habitRow(readOnly)}`}>
          <div className="flex flex-col gap-3.5 empty:hidden min-[880px]:gap-3 min-[1180px]:col-span-3 min-[1180px]:mb-2 min-[1180px]:-ml-[17px] wide:-ml-[21px]">
            <ViewPill />
            <ViewNote days />
          </div>
          {active.some((h) => h.startDate <= today) && (
            <ChainDates today={today} className="leading-4 not-min-[1180px]:hidden min-[1180px]:col-start-4" />
          )}
        </div>
        {list.isPending && <p className="late text-[14px] text-ink-muted">{t.common.loading}</p>}
        {list.isError && (
          <p role="alert" className="text-[14px] text-danger">
            {t.habits.failed}
          </p>
        )}
        {empty && (
          <EmptyState icon="habits" className="flex-1 justify-center">
            {t.habits.none}
            {!readOnly && (
              <Link
                href="/habits/new"
                scroll={false}
                data-changes="add"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-track px-3.5 text-[13px] font-semibold text-ink"
              >
                <Icon name="plus" size={16} />
                {t.habits.add}
              </Link>
            )}
          </EmptyState>
        )}
        {list.data && (
          <HabitCards
            key={viewing}
            habits={[...due, ...others]}
            today={today}
            side={first ? "below" : readOnly ? "right" : "left"}
            readOnly={readOnly}
            onCheck={check}
          />
        )}
        {archived.length > 0 && (
          <button
            type="button"
            aria-expanded={archiveOpen}
            onClick={() => setArchiveOpen(!archiveOpen)}
            // 8px more to press on each side.
            className="relative flex items-center gap-2 self-start p-1 text-[13px] font-semibold text-ink-muted after:absolute after:-inset-2"
          >
            <Icon name="chevron" size={14} className={`flex-none transition-transform duration-200 ${archiveOpen ? "rotate-90" : ""}`} />
            <span>
              {t.habits.archived} · <Rolling value={archived.length} />
            </span>
          </button>
        )}
        <Fold open={archiveOpen && archived.length > 0}>
          <ArchivedCards
            cards={archived.map((h) => ({
              habit: h,
              busy: archive.isPending,
              onRestore: readOnly ? undefined : () => archive.mutate({ id: h.id, archived: false }),
              onDelete: readOnly ? undefined : () => setDeleting(h.id),
            }))}
          />
        </Fold>
      </div>
      {!readOnly && (
        <Link
          href="/habits/new"
          scroll={false}
          data-changes="add"
          aria-label={t.habits.add}
          className="fixed right-[18px] bottom-[calc(var(--tab-bar)+6px)] z-10 grid size-14 place-items-center rounded-2xl bg-ink text-paper min-[880px]:hidden"
        >
          <SnowCap />
          <Icon name="plus" size={26} strokeWidth={2.2} />
        </Link>
      )}
      <DeleteHabit id={deleting} onClose={() => setDeleting(undefined)} />
      {failed && <Toast onDone={failed.reset}>{t.messages.MSG21}</Toast>}
    </main>
  );
}
