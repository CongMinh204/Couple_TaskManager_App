"use client";

import { useState } from "react";
import { TitleSky } from "@/components/noel/night-sky";
import { ViewNote, ViewPill } from "@/components/shell/view-switch";
import { Switch } from "@/components/ui/switch";
import { useSession } from "@/hooks/use-account";
import { useHabits } from "@/hooks/use-habits";
import { useStatistics, type ShownStats } from "@/hooks/use-statistics";
import { useViewing } from "@/hooks/use-viewing";
import { useTexts } from "@/i18n/use-texts";
import type { StatSpan } from "@/server/dtos/statistics";
import { MeasureCard } from "./measure-card";
import { SpanPills } from "./span-pills";
import type { Person } from "./stats-format";
import { StreakCard } from "./streak-card";

/** On computers the two charts take the height that the streaks leave; a low window scrolls. */
function Numbers({ shown: { span, partnerId, people }, name, stale }: { shown: ShownStats; name: (who: Person["who"]) => Pick<Person, "name" | "timeZone">; stale: boolean }) {
  const named = people.map((p): Person => ({ ...p, ...name(p.who), ownerId: p.who === "partner" ? partnerId : undefined }));
  // Another span, or other people, start without a pressed column.
  const key = JSON.stringify([span, people.map((p) => p.who)]);
  return (
    <div
      aria-busy={stale}
      className={`flex flex-col gap-3.5 transition-opacity duration-200 *:rise *:nth-2:[--turn:1] min-[880px]:flex-1 min-[880px]:gap-4 min-[1600px]:gap-5 ${stale ? "opacity-60" : ""}`}
    >
      <div className="flex flex-col gap-3.5 min-[880px]:flex-1 min-[880px]:gap-4 min-[1240px]:flex-row min-[1600px]:gap-5">
        <MeasureCard key={`tasks ${key}`} people={named} measure="completed" span={span} />
        <MeasureCard key={`time ${key}`} people={named} measure="focusMinutes" span={span} />
      </div>
      <StreakCard people={named} partnerId={partnerId} />
    </div>
  );
}

/** SC-12 Thống kê (UC-33, UC-34). */
export function StatsScreen() {
  const t = useTexts();
  const me = useSession().data;
  const { viewing, partner, readOnly } = useViewing();
  const [span, setSpan] = useState<StatSpan>({ period: "7d" });
  /** Whose side was open when comparing began: picking the other one ends it. */
  const [comparing, setComparing] = useState<typeof viewing>();
  if (comparing && (!partner || comparing !== viewing)) setComparing(undefined);
  const compare = !!comparing;
  const { data, isPending, isPaused, isError, isPlaceholderData } = useStatistics(span, compare);
  // The habits that are new on the screen are asked for together with the numbers, not after them.
  useHabits(compare === readOnly ? undefined : partner?.id);
  const failed = isError || (isPending && isPaused);

  const myZone = me?.timeZone ?? "UTC";
  const name = (who: Person["who"]) =>
    who === "me" ? { name: t.couple.me, timeZone: myZone } : { name: partner?.displayName ?? "", timeZone: partner?.timeZone ?? myZone };

  return (
    <main className="px-[18px] pt-(--top) pb-8 min-[880px]:flex min-[880px]:min-h-dvh min-[880px]:px-9 min-[880px]:py-7">
      <div className="flex min-w-0 flex-1 flex-col gap-3.5 min-[880px]:gap-4">
        <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 min-[880px]:grid-cols-[minmax(0,1fr)_auto_auto] min-[880px]:items-start min-[880px]:gap-4">
          {/* Behind the first row, with the title and the switch. */}
          <TitleSky lonePine={false} className="-inset-x-[18px] row-[1/2]" />
          <h1 className="night-top text-[30px] font-bold tracking-[-0.02em] min-[880px]:col-span-3 min-[880px]:leading-[1.15]">{t.nav.stats}</h1>
          <div className="order-1 col-span-2 flex min-w-0 flex-col gap-3.5 empty:hidden min-[880px]:gap-2.5 min-[1100px]:col-span-1">
            <ViewPill />
            {!compare && <ViewNote days />}
          </div>
          {/* A line of its own where the three do not fit beside each other. */}
          <div
            className={`order-2 col-span-2 min-[880px]:col-span-3 min-[880px]:flex min-[880px]:items-center min-[1100px]:h-[42px] ${
              partner ? "min-[1100px]:col-span-1" : "min-[1100px]:col-span-2"
            }`}
          >
            <SpanPills span={span} timeZone={name(compare ? "me" : viewing).timeZone} onChange={setSpan} />
          </div>
          {partner && (
            <label className="night-top flex items-center gap-2 text-[13px] font-semibold whitespace-nowrap min-[880px]:order-1 min-[880px]:ml-1 min-[880px]:h-[42px] min-[1100px]:order-3">
              <span>
                {t.stats.compare}
                <span className="hidden min-[1100px]:inline"> {t.stats.compareWith}</span>
              </span>
              <Switch label={t.stats.compareBoth} checked={compare} onChange={(on) => setComparing(on ? viewing : undefined)} />
            </label>
          )}
        </div>
        {isPending && !failed && <p className="late text-[14px] text-ink-muted">{t.common.loading}</p>}
        {failed && (
          <p role="alert" className="text-[14px] text-danger">
            {t.stats.failed}
          </p>
        )}
        {data && <Numbers shown={data} name={name} stale={isPlaceholderData} />}
      </div>
    </main>
  );
}
