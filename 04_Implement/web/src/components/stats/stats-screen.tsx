"use client";

import { useState } from "react";
import { ViewNote, ViewPill } from "@/components/shell/view-switch";
import { PillSwitch } from "@/components/ui/pill-switch";
import { Switch } from "@/components/ui/switch";
import { useHabits } from "@/hooks/use-habits";
import { useStatistics, type ShownStats } from "@/hooks/use-statistics";
import { useViewing } from "@/hooks/use-viewing";
import type { StatPeriod } from "@/server/dtos/statistics";
import { MeasureCard } from "./measure-card";
import { PERIODS } from "./stats-format";
import { StreakCard } from "./streak-card";

/** On computers the two charts take the height that the streaks leave; a low window scrolls. */
function Numbers({ shown: { period, partnerId, people }, partnerName, stale }: { shown: ShownStats; partnerName: string; stale: boolean }) {
  const named = people.map((p) => ({ ...p, name: p.who === "me" ? "Tôi" : partnerName }));
  return (
    <div
      aria-busy={stale}
      className={`flex flex-col gap-3.5 transition-opacity duration-200 min-[880px]:flex-1 min-[880px]:gap-4 min-[1600px]:gap-5 ${stale ? "opacity-60" : ""}`}
    >
      <div className="flex flex-col gap-3.5 min-[880px]:flex-1 min-[880px]:gap-4 min-[1240px]:flex-row min-[1600px]:gap-5">
        <MeasureCard people={named} measure="completed" period={period} />
        <MeasureCard people={named} measure="focusMinutes" period={period} />
      </div>
      <StreakCard people={named} partnerId={partnerId} />
    </div>
  );
}

/** SC-12 Thống kê (UC-33, UC-34). */
export function StatsScreen() {
  const { viewing, partner, readOnly } = useViewing();
  const [period, setPeriod] = useState<StatPeriod>("7d");
  /** Whose side was open when comparing began: picking the other one ends it. */
  const [comparing, setComparing] = useState<typeof viewing>();
  if (comparing && (!partner || comparing !== viewing)) setComparing(undefined);
  const compare = !!comparing;
  const { data, isPending, isPaused, isError, isPlaceholderData } = useStatistics(period, compare);
  // The habits that are new on the screen are asked for together with the numbers, not after them.
  useHabits(compare === readOnly ? undefined : partner?.id);
  const failed = isError || (isPending && isPaused);

  return (
    <main className="px-[18px] pt-11 pb-8 min-[880px]:flex min-[880px]:min-h-dvh min-[880px]:px-9 min-[880px]:py-7">
      <div className="flex min-w-0 flex-1 flex-col gap-3.5 min-[880px]:gap-4">
        <h1 className="text-[30px] font-bold tracking-[-0.02em] min-[880px]:leading-[1.15]">Thống kê</h1>
        <div className="flex flex-col gap-3.5 min-[880px]:flex-row min-[880px]:gap-4">
          <div className="flex min-w-0 flex-col gap-3.5 empty:hidden min-[880px]:flex-1 min-[880px]:gap-2.5">
            <ViewPill />
            {!compare && <ViewNote days />}
          </div>
          <div className="flex items-center justify-between gap-2 max-[339px]:gap-0.5 min-[880px]:ml-auto min-[880px]:h-[42px] min-[880px]:gap-5">
            <PillSwitch label="Khoảng thời gian" value={period} options={PERIODS} onChange={setPeriod} item="px-3 py-[5px] max-[339px]:px-2" />
            {partner && (
              <label className="flex items-center gap-2 text-[13px] font-semibold whitespace-nowrap max-[339px]:gap-1.5">
                <span>
                  So sánh<span className="hidden min-[980px]:inline"> 2 người</span>
                </span>
                <Switch label="So sánh 2 người" checked={compare} onChange={(on) => setComparing(on ? viewing : undefined)} />
              </label>
            )}
          </div>
        </div>
        {isPending && !failed && <p className="text-[14px] text-ink-muted">Đang tải…</p>}
        {failed && (
          <p role="alert" className="text-[14px] text-danger">
            Không tải được thống kê.
          </p>
        )}
        {data && <Numbers shown={data} partnerName={partner?.displayName ?? ""} stale={isPlaceholderData} />}
      </div>
    </main>
  );
}
