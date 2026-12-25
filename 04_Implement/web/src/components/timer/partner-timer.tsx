"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { SnowGlobe } from "@/components/noel/snow-globe";
import { PriorityChip } from "@/components/tasks/task-bits";
import { clock } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { historyAddress, useShownHistory } from "@/hooks/use-shown-history";
import { timerKeys, usePartnerTimer, useTimeLeft } from "@/hooks/use-timer";
import { useViewing } from "@/hooks/use-viewing";
import { countdownText } from "@/lib/timer";
import type { PartnerSessionDto } from "@/server/dtos/timer";
import { FocusBars, PeriodPills, PeriodStepper } from "./focus-bars";
import { TYPE_LABELS } from "./timer-format";

/** Time for the server to save a session that has just ended. */
const SAVED_MS = 2000;
const STROKE = 10;

/** The ring of the boards is as thick at both of its sizes. */
function Arc({ size, part, className }: { size: number; part: number; className: string }) {
  const circle = { cx: size / 2, cy: size / 2, r: size / 2 - STROKE, pathLength: 1 };
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      strokeWidth={STROKE}
      aria-hidden="true"
      className={`absolute inset-0 size-full -rotate-90 ${className}`}
    >
      <circle {...circle} className="stroke-track" />
      <circle {...circle} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - part} className="stroke-ink" />
    </svg>
  );
}

/** Their session: the time counts on this device, and nothing can be pressed. */
function LiveSession({ session, left, name, timeZone }: { session: PartnerSessionDto; left: number; name: string; timeZone: string }) {
  const paused = !!session.pausedAt;
  const part = left / (session.minutes * 60_000);
  const { task } = session;
  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-hairline bg-surface p-3.5 wide:h-full wide:p-6">
      <div className="flex items-center gap-2 text-[14px]">
        <span className={`size-2 flex-none rounded-full ${paused ? "bg-ink-muted" : "bg-accent"}`} />
        <b className="min-w-0 font-semibold wrap-break-word">
          {name} {paused ? "đang tạm dừng" : "đang tập trung"}
        </b>
      </div>
      <div className="@container relative grid size-[190px] place-items-center self-center min-[880px]:size-[260px] wide:my-auto wide:size-[clamp(240px,100dvh-440px,440px)]">
        <SnowGlobe gone={1 - part} className="inset-[6.8%] min-[880px]:inset-[5%]" />
        <Arc size={190} part={part} className={`min-[880px]:hidden ${paused ? "opacity-50" : ""}`} />
        <Arc size={260} part={part} className={`hidden min-[880px]:block ${paused ? "opacity-50" : ""}`} />
        <div className="night relative text-center">
          <div className="text-[13px] text-ink-muted">{TYPE_LABELS[session.type]}</div>
          <div role="timer" className="text-[47px] leading-[1.05] font-semibold tracking-[-0.03em] min-[880px]:text-[25cqw]">
            {countdownText(left)}
          </div>
          <div className="text-[13px] text-ink-muted">{paused ? "Tạm dừng" : `xong lúc ${clock(session.endsAt, timeZone)}`}</div>
        </div>
      </div>
      <div className="flex items-center gap-3 border-t border-hairline pt-3">
        <Icon name={session.isPrivate ? "lock" : "today"} className="flex-none text-ink-muted" />
        <span className="min-w-0 flex-1 wrap-break-word">
          <span className="block text-[12px] text-ink-muted">Việc đang tập trung</span>
          {session.isPrivate ? "Việc riêng tư" : (task?.title ?? "Không gắn việc")}
        </span>
        {task && <PriorityChip priority={task.priority} />}
      </div>
    </div>
  );
}

/** The timer tab of the partner (SC-07, BR-04): the focus session they are in, and where their time went (SC-08). */
export function PartnerTimer() {
  const client = useQueryClient();
  const router = useRouter();
  const { partner } = useViewing();
  const history = useShownHistory();
  const { data, isError } = usePartnerTimer(partner?.id);

  const asked = data?.session ?? null;
  const left = useTimeLeft({ session: asked, skew: data?.skew });
  // Their own app may not have said yet that it is over.
  const session = left > 0 ? asked : null;

  const running = session?.id;
  const before = useRef<string>(undefined);
  useEffect(() => {
    const ended = before.current && before.current !== running;
    before.current = running;
    if (!ended) return;
    const id = setTimeout(() => {
      void client.invalidateQueries({ queryKey: timerKeys.partner });
      void client.invalidateQueries({ queryKey: timerKeys.histories });
    }, SAVED_MS);
    return () => clearTimeout(id);
  }, [client, running]);

  if (!partner) return null;
  return (
    <div
      className={`flex flex-col gap-3.5 min-[880px]:gap-4 ${
        session ? "min-[880px]:flex-row min-[880px]:items-start min-[880px]:gap-6 wide:flex-1 wide:items-stretch" : ""
      }`}
    >
      <section aria-label={`Phiên của ${partner.displayName}`} className={`min-w-0 empty:hidden ${session ? "min-[880px]:flex-[1_1_340px]" : ""}`}>
        {session && <LiveSession session={session} left={left} name={partner.displayName} timeZone={history.timeZone} />}
        {!session && isError && (
          <p role="alert" className="text-[14px] text-danger">
            Không tải được phiên đang chạy.
          </p>
        )}
        {data && !session && !isError && (
          <div className="flex items-center gap-3 rounded-[10px] border border-hairline bg-surface p-3.5 text-ink-muted">
            <Icon name="timer" />
            <span className="min-w-0 wrap-break-word">Không thấy {partner.displayName} trong phiên nào</span>
          </div>
        )}
      </section>
      <section
        aria-labelledby="partner-history"
        className={`flex min-w-0 flex-col gap-3.5 ${session ? "min-[880px]:flex-[1.25_1_420px]" : ""}`}
      >
        <div className="flex flex-col gap-3.5 min-[880px]:flex-row min-[880px]:items-center min-[880px]:justify-between">
          <h2 id="partner-history" className="mt-1 text-[15px] font-bold">
            Lịch sử tập trung
          </h2>
          <PeriodPills history={history} />
        </div>
        <PeriodStepper history={history} />
        <FocusBars history={history} onOpen={(row) => router.push(`/timer/history${historyAddress({ ...history.place, row })}`)} />
      </section>
    </div>
  );
}
