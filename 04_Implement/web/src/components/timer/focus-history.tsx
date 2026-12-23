"use client";

import Link from "next/link";
import { useState } from "react";
import { ViewNote } from "@/components/shell/view-switch";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { longDate } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { PillSwitch } from "@/components/ui/pill-switch";
import { useSession, useSettings } from "@/hooks/use-account";
import { useFocusHistory } from "@/hooks/use-timer";
import { useViewing } from "@/hooks/use-viewing";
import { monthTitle, rangeTitle } from "@/lib/calendar";
import { localDate } from "@/lib/task-groups";
import { focusTotals, hoursMinutes, periodRange } from "@/lib/timer";
import type { HistoryPeriod, SessionGroupDto } from "@/server/dtos/timer";
import { SessionRow } from "./session-row";

const PERIODS: { value: HistoryPeriod; label: string }[] = [
  { value: "day", label: "Ngày" },
  { value: "week", label: "Tuần" },
  { value: "month", label: "Tháng" },
];
/** Headings of the current group and the one before it. */
const RECENT: Record<HistoryPeriod, [string, string]> = {
  day: ["Hôm nay", "Hôm qua"],
  week: ["Tuần này", "Tuần trước"],
  month: ["Tháng này", "Tháng trước"],
};
const TITLE: Record<HistoryPeriod, (group: SessionGroupDto) => string> = {
  day: (g) => longDate(g.from),
  week: (g) => rangeTitle(g.from, g.to),
  month: (g) => monthTitle(g.from),
};

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-[3px] rounded-[10px] border border-hairline bg-surface p-3">
      <span className="text-[12px] font-semibold text-ink-muted">{label}</span>
      <span className="text-[20px] font-bold">{value}</span>
    </div>
  );
}

/** SC-08 (UC-24, UC-25): completed sessions of the person being viewed. */
export function FocusHistory() {
  const timeZone = useSession().data?.timeZone ?? "UTC";
  const weekStart = useSettings().data?.settings.weekStart ?? 1;
  const { ownerId, readOnly } = useViewing();
  const { isHidden, removeSession } = usePendingDeletes();
  const [period, setPeriod] = useState<HistoryPeriod>("day");
  const today = localDate(new Date(), timeZone);
  const history = useFocusHistory({ ownerId, period, date: today });

  const groups = (history.data?.groups ?? [])
    .map((g) => ({ ...g, sessions: g.sessions.filter((s) => !isHidden(s)) }))
    .filter((g) => g.sessions.length > 0);
  const [current, previous] = [0, 1].map((back) => periodRange(period, today, weekStart, back).from);
  const { minutes, count } = focusTotals(groups.find((g) => g.from === current)?.sessions ?? []);

  return (
    <>
      <div className="self-start">
        <PillSwitch label="Nhóm theo" value={period} options={PERIODS} onChange={setPeriod} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Tile label="Tổng tập trung" value={hoursMinutes(minutes)} />
        <Tile label="Số phiên" value={String(count)} />
        <Tile label="TB mỗi phiên" value={`${count ? Math.round(minutes / count) : 0}p`} />
      </div>
      {history.isPending && <p className="text-[14px] text-ink-muted">Đang tải…</p>}
      {history.isError && (
        <p role="alert" className="text-[14px] text-danger">
          Không tải được lịch sử.
        </p>
      )}
      {history.data && groups.length === 0 && <p className="text-[14px] text-ink-muted">Chưa có phiên nào.</p>}
      <div className="flex flex-col gap-3.5 empty:hidden wide:grid wide:grid-cols-2 wide:items-start wide:gap-x-10 wide:gap-y-6">
        {groups.map((g) => (
          <section key={g.from} className="min-w-0">
            <h3 className="px-1 pb-1.5 text-[13px] font-semibold text-ink-muted">
              {g.from === current ? RECENT[period][0] : g.from === previous ? RECENT[period][1] : TITLE[period](g)}
            </h3>
            <ul className="border-b border-hairline">
              {g.sessions.map((s) => (
                <SessionRow
                  key={s.id}
                  session={s}
                  timeZone={timeZone}
                  withDate={period !== "day"}
                  onDelete={readOnly || history.data?.readOnly ? undefined : () => removeSession(s)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

export function FocusHistoryScreen() {
  const { readOnly } = useViewing();
  return (
    <main className="px-[18px] pt-11 pb-8 min-[880px]:px-9 min-[880px]:pt-7 min-[880px]:pb-12">
      <div className="flex max-w-[760px] flex-col gap-3.5 wide:max-w-none">
        <div className="-ml-2 flex items-center gap-2">
          <Link href="/timer" aria-label="Quay lại" className="grid size-10 place-items-center">
            <Icon name="back" />
          </Link>
          <h2 className="flex-1 text-[17px] font-bold">Lịch sử tập trung</h2>
        </div>
        {readOnly && <ViewNote />}
        <FocusHistory />
      </div>
    </main>
  );
}
