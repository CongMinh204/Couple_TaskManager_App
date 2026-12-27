"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ViewNote } from "@/components/shell/view-switch";
import { Icon } from "@/components/ui/icons";
import { Toast } from "@/components/ui/toast";
import { historyAddress, useShownHistory } from "@/hooks/use-shown-history";
import { useMoveSession } from "@/hooks/use-timer";
import { useTexts } from "@/i18n/use-texts";
import { changeTo, closeLayer, openAt } from "@/lib/address";
import type { HistorySessionDto } from "@/server/dtos/timer";
import { FocusBars, PeriodPills, PeriodStepper } from "./focus-bars";
import { FocusTask } from "./focus-task";
import { shareTitle } from "./history-format";
import { MoveSession } from "./move-session";

/** The sessions of a row, as something open over the list (phones). */
const ROW = "row";

const header = "-ml-2 flex items-center gap-2";
const back = "grid size-10 flex-none place-items-center rounded-lg hover:bg-track";

/**
 * SC-08 (UC-24, UC-25): where the focus time of a day, week or month went. A row opens its sessions: in place of
 * the list on phones, beside it on computers.
 */
export function FocusHistoryScreen() {
  const t = useTexts();
  const history = useShownHistory();
  const move = useMoveSession();
  const [moving, setMoving] = useState<HistorySessionDto>();
  const { place, shares, sessions, readOnly, timeZone, isPending } = history;
  const open = shares.find((s) => s.key === place.row);
  const list = historyAddress({ ...place, row: undefined });

  const openRow = (row: string) => {
    const url = historyAddress({ ...place, row });
    // On computers the list stays, so there is nothing to go back to.
    if (place.row || window.matchMedia("(min-width: 880px)").matches) changeTo(url);
    else openAt(ROW, url);
  };
  // Its last session was moved or deleted, or it has none in the period that shows now.
  const gone = !!place.row && !isPending && !open;
  useEffect(() => {
    if (gone) closeLayer(ROW, list);
  }, [gone, list]);

  return (
    <main className="px-[18px] pt-[calc(var(--clock)+var(--under))] pb-8 min-[880px]:px-9 min-[880px]:pt-7 min-[880px]:pb-12">
      <div className="flex max-w-[1040px] flex-col gap-3.5 min-[880px]:gap-4 wide:max-w-none">
        <div className={`${header} ${open ? "hidden min-[880px]:flex" : ""}`}>
          <Link href={readOnly ? `/timer${list}` : "/timer"} aria-label={t.common.back} className={back}>
            <Icon name="back" />
          </Link>
          <h1 className="flex-1 text-[17px] font-bold">{t.history.title}</h1>
        </div>
        {open && (
          <div className={`${header} min-[880px]:hidden`}>
            {readOnly ? (
              <Link href={`/timer${list}`} aria-label={t.common.back} className={back}>
                <Icon name="back" />
              </Link>
            ) : (
              <button type="button" onClick={() => closeLayer(ROW, list)} aria-label={t.common.back} className={back}>
                <Icon name="back" />
              </button>
            )}
            <h1 className="min-w-0 flex-1 text-[17px] font-bold wrap-break-word">{shareTitle(t, open)}</h1>
          </div>
        )}
        {readOnly && <ViewNote />}

        <div className={`flex flex-col gap-3.5 min-[880px]:flex-row min-[880px]:items-center min-[880px]:gap-5 ${open ? "max-[880px]:hidden" : ""}`}>
          <PeriodPills history={history} />
          <div className="min-[880px]:w-[300px]">
            <PeriodStepper history={history} />
          </div>
        </div>

        <div className="rise flex items-start gap-7">
          <section
            aria-label={t.timer.byTask}
            className={`flex min-w-0 flex-1 flex-col gap-3.5 ${open ? "max-[880px]:hidden min-[880px]:flex-[1.35_1_420px]" : "min-[880px]:gap-4"}`}
          >
            <FocusBars history={history} onOpen={openRow} />
          </section>
          {open && (
            <section
              key={`${open.key} ${list}`}
              aria-label={shareTitle(t, open)}
              className="flex min-w-0 flex-1 flex-col gap-3.5 min-[880px]:sticky min-[880px]:top-[calc(var(--banner)+28px)] min-[880px]:max-h-[calc(var(--screen)-56px)] min-[880px]:flex-[1_1_374px] min-[880px]:gap-3 min-[880px]:overflow-y-auto min-[880px]:rounded-[10px] min-[880px]:[scrollbar-width:thin] min-[880px]:border min-[880px]:border-hairline min-[880px]:bg-surface min-[880px]:p-4"
            >
              <div className="hidden items-start min-[880px]:flex">
                <h2 className="min-w-0 flex-1 text-[16px] font-bold wrap-break-word">{shareTitle(t, open)}</h2>
                <button
                  type="button"
                  onClick={() => closeLayer(ROW, list)}
                  aria-label={t.common.close}
                  className="-mt-1 -mr-1.5 grid size-8 flex-none place-items-center rounded-lg hover:bg-track"
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
              <FocusTask share={open} history={history} onMove={setMoving} />
            </section>
          )}
        </div>
      </div>

      {moving && (
        <MoveSession
          session={moving}
          known={sessions}
          timeZone={timeZone}
          onPick={(task) => move.mutate({ id: moving.id, task })}
          onClose={() => setMoving(undefined)}
        />
      )}
      {move.isError && <Toast onDone={move.reset}>{t.messages.MSG21}</Toast>}
    </main>
  );
}
