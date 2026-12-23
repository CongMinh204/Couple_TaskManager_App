"use client";

import { clock } from "@/components/tasks/task-format";
import { Icon } from "@/components/ui/icons";
import { isFocus } from "@/lib/timer";
import type { TimerSessionDto } from "@/server/dtos/timer";
import { TYPE_LABELS } from "./timer-format";

/** A completed session of today, with its start in the viewer's time zone (SC-07 on computers). */
export function SessionRow({ session, timeZone }: { session: TimerSessionDto; timeZone: string }) {
  const focus = isFocus(session.type);
  return (
    <li className="flex items-center gap-3 border-t border-hairline px-1 py-[11px]">
      <span className={`grid size-9 flex-none place-items-center rounded-[10px] ${focus ? "bg-highlight" : "bg-track"}`}>
        <Icon name={focus ? "timer" : "cup"} size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium break-words">{session.task?.title ?? "(Không gắn việc)"}</span>
        <span className="text-[12px] text-ink-muted">
          {TYPE_LABELS[session.type]} · {clock(session.startedAt, timeZone)}
        </span>
      </span>
      <b className="text-[14px] whitespace-nowrap">{session.minutes} phút</b>
    </li>
  );
}
