"use client";

import { clock, shortDate } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { SwipeRow } from "@/components/ui/swipe-row";
import { localDate } from "@/lib/task-groups";
import { isFocus } from "@/lib/timer";
import type { TimerSessionDto } from "@/server/dtos/timer";
import { TYPE_LABELS } from "./timer-format";

/** SC-08 field 5: a completed session, with its start in the viewer's time zone. */
export function SessionRow({
  session,
  timeZone,
  withDate = false,
  onDelete,
}: {
  session: TimerSessionDto;
  timeZone: string;
  /** For lists where the heading is not the day. */
  withDate?: boolean;
  onDelete?: () => void;
}) {
  const focus = isFocus(session.type);
  const title = session.task?.title ?? "(Không gắn việc)";
  const date = withDate ? `${shortDate(localDate(new Date(session.startedAt), timeZone))} · ` : "";
  return (
    <SwipeRow onDelete={onDelete} content={`items-center gap-3 px-1 py-[11px] ${onDelete ? "bg-paper" : ""}`}>
      <span className={`grid size-9 flex-none place-items-center rounded-[10px] ${focus ? "bg-highlight" : "bg-track"}`}>
        <Icon name={focus ? "timer" : "cup"} size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium break-words">{title}</span>
        <span className="text-[12px] text-ink-muted">
          {TYPE_LABELS[session.type]} · {date}
          {clock(session.startedAt, timeZone)}
        </span>
      </span>
      <b className="text-[14px] whitespace-nowrap">{session.minutes} phút</b>
      {onDelete && (
        // Takes no room until the row is pointed at or the button has the focus (D6).
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Xóa phiên ${TYPE_LABELS[session.type]} ${date}${clock(session.startedAt, timeZone)}`}
          className="-my-1.5 -ml-3 grid h-9 w-0 place-items-center overflow-hidden rounded-lg text-ink-muted group-hover:ml-0 group-hover:w-9 hover:bg-track hover:text-danger focus-visible:ml-0 focus-visible:w-9"
        >
          <Icon name="trash" size={18} />
        </button>
      )}
    </SwipeRow>
  );
}
