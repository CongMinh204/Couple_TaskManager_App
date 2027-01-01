"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";
import { Digits } from "@/components/ui/digits";
import { Icon } from "@/components/ui/icons";
import { CloseButton, Floating, POPUP_PLACE } from "@/components/ui/popup";
import { useSession, useSettings } from "@/hooks/use-account";
import { closeTask, leaveTask, useOpenTask } from "@/hooks/use-task-place";
import { useSetTaskDone, useTask } from "@/hooks/use-tasks";
import { useTaskTimer, useTimeLeft, type TaskSession } from "@/hooks/use-timer";
import { useTexts } from "@/i18n/use-texts";
import { taskDay } from "@/lib/calendar";
import { isGone } from "@/lib/error-text";
import { countdownText } from "@/lib/timer";
import { useDeleteTask } from "./delete-task";
import { usePendingDeletes } from "./pending-deletes";
import { CheckBox, LabelTag, PriorityChip } from "./task-bits";
import { FocusedTime, Subtasks, TaskNotes } from "./task-details";
import { clock, focusLabel, leadLabel, reminderLabel, timeRange } from "./task-format";
import { StartButton } from "./task-timer";

/** The session of the task, in place of the time spent on it. */
function RunningSession({ running, focusSeconds, timeZone }: { running: TaskSession; focusSeconds: number; timeZone: string }) {
  const t = useTexts();
  const { session } = running;
  const left = useTimeLeft(running);
  const paused = !!session.pausedAt;
  return (
    <section aria-label={t.timer.running} className="flex flex-col gap-3 rounded-xl border border-hairline bg-surface p-4">
      <div className="flex items-center gap-3">
        <span className={`grid size-10 flex-none place-items-center rounded-lg ${paused ? "bg-track" : "bg-highlight"}`}>
          <Icon name={paused ? "pause" : "timer"} />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-medium">{paused ? t.timer.paused : t.timer.focusing}</b>
          <span className="text-sm text-ink-muted">
            {t.timer.types[session.type]}
            {!paused && ` · ${t.timer.doneAt(clock(session.endsAt, timeZone))}`}
          </span>
        </span>
        <b role="timer" className={`text-2xl leading-none font-medium ${paused ? "text-ink-muted" : ""}`}>
          <Digits>{countdownText(left)}</Digits>
        </b>
      </div>
      <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-track">
        <div
          className={`h-full rounded-full bg-ink ${paused ? "opacity-50" : ""}`}
          style={{ width: `${(100 * left) / (session.minutes * 60_000)}%` }}
        />
      </div>
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-ink-muted">{t.tasks.focusedOnThis}</span>
        <b className="font-medium">{focusLabel(t, focusSeconds)}</b>
      </div>
    </section>
  );
}

const action =
  "inline-flex h-11 flex-none items-center justify-center gap-2 rounded-lg px-4 text-base font-medium whitespace-nowrap";

function OpenTask({ id }: { id: string }) {
  const t = useTexts();
  const title = useId();
  const me = useSession().data;
  const ownHour = useSettings().data?.settings.allDayReminderTime;
  const { data, error } = useTask(id);
  const setDone = useSetTaskDone();
  const { running } = useTaskTimer(id);
  const { isHidden } = usePendingDeletes();
  const del = useDeleteTask(closeTask);

  const task = data && !isHidden(data) ? data : undefined;
  const done = task?.status === "done";
  const readOnly = !me || task?.ownerId !== me.id;
  const timeZone = me?.timeZone ?? "UTC";
  return (
    <>
      <Floating labelledBy={title} onClose={closeTask} className={`${POPUP_PLACE} overflow-y-auto`}>
        <div className="flex flex-col gap-4 px-5 pt-5 pb-[max(28px,env(safe-area-inset-bottom))] min-[880px]:pb-5">
          <div className="flex items-start gap-3">
            {task && (
              <span className="mt-1">
                <CheckBox
                  checked={done}
                  disabled={readOnly}
                  label={done ? t.tasks.uncheck : t.tasks.check}
                  onChange={(checked) => setDone.mutate({ id, done: checked })}
                />
              </span>
            )}
            <div className="min-w-0 flex-1">
              {task ? (
                <>
                  <h3
                    id={title}
                    className={`text-xl font-medium wrap-break-word ${done ? "text-ink-muted line-through" : ""}`}
                  >
                    {task.title}
                  </h3>
                  <p className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
                    <Icon name="calendar" size={16} />
                    {t.dates.long(taskDay(task, timeZone))} · {timeRange(t, task, timeZone)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
                    <PriorityChip priority={task.priority} />
                    {task.label && <LabelTag label={task.label} />}
                    {task.leadMinutes !== null && (
                      <span className="inline-flex items-center gap-1">
                        <Icon name="bell" size={16} />
                        {task.isAllDay
                          ? reminderLabel(t, task, readOnly ? undefined : ownHour)
                          : task.leadMinutes
                            ? t.tasks.remindedBefore(leadLabel(t, task.leadMinutes))
                            : t.tasks.remindedAtStart}
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <p id={title} className="text-base text-ink-muted">
                  {data || isGone(error) ? t.tasks.gone : error ? t.tasks.notLoaded : t.common.loading}
                </p>
              )}
            </div>
            <CloseButton className="-mt-1 -mr-2" />
          </div>
          {task && (
            <>
              {running ? (
                <RunningSession running={running} focusSeconds={task.focusSeconds} timeZone={timeZone} />
              ) : (
                <FocusedTime task={task} />
              )}
              <TaskNotes task={task} />
              <Subtasks task={task} readOnly={readOnly} dense />
              {setDone.isError && (
                <p role="alert" className="text-sm text-danger">
                  {t.messages.MSG21}
                </p>
              )}
              {!readOnly && (
                <div className="flex flex-wrap gap-2">
                  {!running && <StartButton task={task} className={action} replace onNavigate={leaveTask} />}
                  <Link href={`/tasks/${id}/edit`} scroll={false} data-changes="" className={`${action} bg-track`}>
                    <Icon name="pencil" size={16} /> {t.common.edit}
                  </Link>
                  <button type="button" onClick={() => del.request(task)} data-changes="" className={`${action} text-danger hover:bg-track`}>
                    <Icon name="trash" size={16} /> {t.common.delete}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </Floating>
      {del.dialog}
    </>
  );
}

/** Task Details (SC-04, UC-09) over the screen a task was opened from. Read-only for the partner (BR-04). */
export function TaskPopup() {
  const id = useOpenTask();
  // The form behind "Sửa" takes its place, and returns to it.
  const editing = usePathname().endsWith("/edit");
  return id && !editing ? <OpenTask key={id} id={id} /> : null;
}
