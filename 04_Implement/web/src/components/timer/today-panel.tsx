import { clock } from "@/components/tasks/task-format";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icons";
import { focusShares } from "@/lib/focus-history";
import { focusTotals, hoursMinutes, isFocus } from "@/lib/timer";
import type { TimerSessionDto } from "@/server/dtos/timer";
import { Bar, TotalTime } from "./focus-bars";
import { TYPE_LABELS } from "./timer-format";

/** A completed session, with its start in the viewer's time zone. Breaks stay in the background. */
function SessionRow({ session, timeZone }: { session: TimerSessionDto; timeZone: string }) {
  const focus = isFocus(session.type);
  const type = TYPE_LABELS[session.type];
  const start = clock(session.startedAt, timeZone);
  return (
    <li className="fade-in flex items-center gap-3 border-t border-hairline px-1 py-[11px]">
      <span className={`grid size-9 flex-none place-items-center rounded-[10px] ${focus ? "bg-highlight" : "bg-track"}`}>
        <Icon name={focus ? "timer" : "cup"} size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block font-medium wrap-break-word ${focus ? "" : "text-ink-muted"}`}>
          {focus ? (session.task?.title ?? "(Không gắn việc)") : type}
        </span>
        <span className="text-[12px] text-ink-muted">{focus ? `${type} · ${start}` : start}</span>
      </span>
      <b className={`text-[14px] whitespace-nowrap ${focus ? "" : "text-ink-muted"}`}>{session.minutes} phút</b>
    </li>
  );
}

const column = "rise hidden min-w-0 flex-[1_1_340px] flex-col [--turn:1] min-[880px]:flex wide:flex-[2_1_34px]";
const card = "rounded-[10px] border border-hairline bg-surface px-4 pt-4";
const half = `flex flex-col wide:min-h-0 wide:flex-[1_1_0] ${card}`;
/** The scrollbar goes into the space at the right. */
const scroller = "-mr-2 overflow-y-auto pr-2 [scrollbar-width:thin] wide:min-h-0 wide:flex-1";

/**
 * SC-07 on computers: the sessions of today, and under them where their time went (as SC-08). In wide windows both
 * together are as high as the timer beside them, whatever is in them.
 */
export function TodayPanel({ sessions, timeZone }: { sessions: TimerSessionDto[]; timeZone: string }) {
  const { minutes, count } = focusTotals(sessions);
  if (!sessions.length) {
    return (
      <section aria-label="Phiên hôm nay" className={`${column} ${card} gap-1 pb-4`}>
        <div className="flex items-center justify-between">
          <b className="text-[15px]">Hôm nay</b>
          <span className="text-[13px] text-ink-muted">
            {hoursMinutes(minutes)} · {count} phiên
          </span>
        </div>
        <EmptyState icon="timer" className="wide:flex-1 wide:justify-center">
          Chưa có phiên nào hôm nay
        </EmptyState>
      </section>
    );
  }
  const shares = focusShares(sessions.filter((s) => isFocus(s.type)));
  const longest = Math.max(...shares.map((s) => s.minutes));
  return (
    <div className={`${column} gap-4 wide:gap-5 wide:contain-size`}>
      <section aria-label="Các phiên hôm nay" className={`${half} gap-2`}>
        <b className="text-[15px]">Các phiên hôm nay</b>
        <ul tabIndex={0} aria-label="Các phiên" className={`${scroller} max-h-[246px] pb-4 wide:max-h-none`}>
          {sessions.map((s) => (
            <SessionRow key={s.id} session={s} timeZone={timeZone} />
          ))}
        </ul>
      </section>
      <section aria-label="Thống kê hôm nay" className={`${half} gap-2.5 pb-2 wide:pb-0`}>
        <TotalTime minutes={minutes} count={count} period="hôm nay" />
        <ul tabIndex={0} aria-label="Thời gian theo việc" className={`${scroller} wide:pb-4`}>
          {shares.map((share) => (
            <Bar key={share.key} share={share} longest={longest} />
          ))}
        </ul>
      </section>
    </div>
  );
}
