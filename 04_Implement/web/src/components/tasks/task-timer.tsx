"use client";

import Link from "next/link";
import { Digits } from "@/components/ui/digits";
import { Icon } from "@/components/ui/icons";
import { useTaskTimer, useTimeLeft, type TaskSession } from "@/hooks/use-timer";
import { countdownText } from "@/lib/timer";
import type { TaskDto } from "@/server/dtos/task";

const told = ({ session }: TaskSession) => (session.pausedAt ? "Đang tạm dừng" : "Đang tập trung");

function TimeLeft({ running, className }: { running: TaskSession; className: string }) {
  const left = countdownText(useTimeLeft(running));
  return (
    <Link href="/timer" aria-label={`${told(running)}, còn ${left}. Về Hẹn giờ`} className={`${className} bg-highlight`}>
      <Icon name="timer" size={16} />
      <span>
        Còn <Digits>{left}</Digits>
      </span>
    </Link>
  );
}

/**
 * "Bắt đầu" of a task (UC-21). While a session runs there is nothing to start: its own task shows the time left in
 * the same place, and the others nothing. Nor is there anything to start for a done task.
 */
export function StartButton({
  task,
  className,
  ...link
}: {
  task: Pick<TaskDto, "id" | "status">;
  /** Size and shape. */
  className: string;
  replace?: boolean;
  onNavigate?: () => void;
}) {
  const { running, canStart, isPending } = useTaskTimer(task.id);
  if (running) return <TimeLeft running={running} className={className} />;
  if (!canStart || task.status === "done") return null;
  return (
    <Link href={`/timer?task=${task.id}`} className={`${className} bg-ink text-paper ${isPending ? "invisible" : ""}`} {...link}>
      <Icon name="play" size={16} /> Bắt đầu
    </Link>
  );
}

/** Beside the title of the running task in a list. */
export function TimeLeftPill({ running }: { running: TaskSession }) {
  const left = countdownText(useTimeLeft(running));
  return (
    <span
      role="timer"
      aria-label={`${told(running)}, còn ${left}`}
      className="-mt-1 inline-flex h-7 flex-none items-center gap-[5px] self-start rounded-full bg-ink pr-2.5 pl-2 text-[13px] font-semibold text-paper"
    >
      <Icon name="timer" size={15} />
      <Digits>{left}</Digits>
    </span>
  );
}
