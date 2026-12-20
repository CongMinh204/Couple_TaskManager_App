"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader, SettingsLink } from "@/components/shell/page-header";
import { message } from "@/constants/messages";
import { useSession } from "@/hooks/use-account";
import { useLabels, useSetTaskDone, useTaskGroups } from "@/hooks/use-tasks";
import { sortTasks, type SortMode } from "@/lib/task-groups";
import type { TaskDto } from "@/server/dtos/task";
import { useDeleteTask } from "./delete-task";
import { usePendingDeletes } from "./pending-deletes";
import { labelColor, longDate } from "./task-format";
import { TaskRow } from "./task-row";
import { PairingHint } from "@/app/(main)/tasks/pairing-hint";

const chip =
  "h-8 flex-none rounded-full px-3 text-[13px] font-medium transition-colors duration-150 aria-pressed:bg-ink aria-pressed:text-paper bg-track text-ink";

/** SC-02 Hôm nay (UC-04). The partner switch comes with M4. */
export function TaskListScreen() {
  const session = useSession();
  const [labelId, setLabelId] = useState<string | undefined>();
  const [sort, setSort] = useState<SortMode>("time");
  const groups = useTaskGroups({ labelId });
  const labels = useLabels();
  const setDone = useSetTaskDone();
  const { isHidden } = usePendingDeletes();
  const del = useDeleteTask();

  const data = groups.data;
  const viewerTz = session.data?.timeZone ?? "UTC";
  const visible = (list: TaskDto[]) => sortTasks(list.filter((t) => !isHidden(t)), sort);
  const sections = data
    ? ([
        ["Quá hạn", visible(data.overdue)],
        ["Hôm nay", visible(data.today)],
        ["Sắp tới", visible(data.upcoming)],
      ] as const)
    : [];
  const todays = data ? data.today.filter((t) => !isHidden(t)) : [];
  const doneToday = todays.filter((t) => t.status === "done").length;
  const empty = data && sections.every(([, list]) => list.length === 0);

  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-3.5 px-[18px] pt-12 pb-28 min-[880px]:pb-10">
      <PageHeader
        title="Hôm nay"
        subtitle={data ? longDate(data.todayDate) : "\u00a0"}
        action={
          <>
            <Link
              href="/tasks/new"
              className="hidden h-10 items-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-semibold text-paper min-[880px]:flex"
            >
              <span aria-hidden="true" className="text-lg leading-none">+</span> Thêm việc
            </Link>
            <SettingsLink />
          </>
        }
      />
      <PairingHint />

      {data && (
        <section aria-label="Tiến độ hôm nay" className="flex flex-col gap-2 rounded-[10px] border border-hairline bg-surface px-4 py-3">
          <div className="flex items-baseline gap-1">
            <b className="text-[26px] leading-none">{doneToday}</b>
            <span className="text-sm text-ink-muted">/{todays.length} việc</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-track">
            <div
              className="h-full rounded-full bg-accent-2 transition-[width] duration-300"
              style={{ width: `${todays.length ? (doneToday / todays.length) * 100 : 0}%` }}
            />
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {labels.data && labels.data.length > 0 && (
          <div className="-mx-[18px] flex min-w-0 flex-1 gap-2 overflow-x-auto px-[18px]" role="group" aria-label="Lọc theo nhãn">
            <button type="button" className={chip} aria-pressed={!labelId} onClick={() => setLabelId(undefined)}>
              Tất cả
            </button>
            {labels.data.map((l) => (
              <button key={l.id} type="button" className={`${chip} inline-flex items-center gap-1.5`} aria-pressed={labelId === l.id} onClick={() => setLabelId(l.id)}>
                <span className="size-2 rounded-full" style={{ background: labelColor(l.color) }} />
                {l.name}
              </button>
            ))}
          </div>
        )}
        <div className="ml-auto flex items-center gap-1 text-xs text-ink-muted" role="group" aria-label="Sắp xếp">
          <span>Sắp xếp</span>
          {(
            [
              ["time", "Theo giờ"],
              ["priority", "Theo ưu tiên"],
            ] as const
          ).map(([mode, text]) => (
            <button
              key={mode}
              type="button"
              aria-pressed={sort === mode}
              onClick={() => setSort(mode)}
              className="h-8 rounded-md px-2 font-medium aria-pressed:bg-track aria-pressed:text-ink"
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      {groups.isPending && <p className="py-6 text-center text-sm text-ink-muted">Đang tải…</p>}
      {groups.isError && (
        <p role="alert" className="py-6 text-center text-sm text-danger">
          Không tải được danh sách việc.
        </p>
      )}
      {empty && <p className="py-10 text-center text-sm text-ink-muted">{message("MSG20")}</p>}

      {data &&
        sections.map(
          ([title, list]) =>
            (list.length > 0 || (title === "Hôm nay" && !empty)) && (
              <section key={title} aria-label={title}>
                <h2 className="px-1 pb-1 text-[13px] font-semibold text-ink-muted">
                  <span className={title === "Quá hạn" ? "text-danger" : ""}>{title}</span> · {list.length}
                </h2>
                <ul>
                  {list.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      today={data.todayDate}
                      viewerTimeZone={viewerTz}
                      readOnly={data.readOnly}
                      onToggle={(done) => setDone.mutate({ id: task.id, done })}
                      onDelete={() => del.request(task)}
                    />
                  ))}
                </ul>
              </section>
            ),
        )}
      {setDone.isError && (
        <p role="alert" className="text-center text-sm text-danger">
          {message("MSG21")}
        </p>
      )}

      <Link
        href="/tasks/new"
        aria-label="Thêm việc"
        className="fixed right-[18px] bottom-[calc(88px+env(safe-area-inset-bottom))] z-10 grid size-14 place-items-center rounded-2xl bg-ink text-3xl leading-none text-paper shadow-lg min-[880px]:hidden"
      >
        +
      </Link>
      {del.dialog}
    </main>
  );
}
