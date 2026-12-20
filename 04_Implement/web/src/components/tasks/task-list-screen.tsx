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
import { ViewSwitch } from "@/components/shell/view-switch";
import { useViewing } from "@/hooks/use-viewing";

const chip =
  "h-8 flex-none rounded-full px-3 text-[13px] font-medium transition-colors duration-150 aria-pressed:bg-ink aria-pressed:text-paper bg-track text-ink";

/** SC-02 Hôm nay (UC-04); the partner's view is read-only (UC-03). */
export function TaskListScreen() {
  const session = useSession();
  const { ownerId, readOnly } = useViewing();
  const [filter, setFilter] = useState<{ owner?: string; labelId?: string }>(
    {},
  );
  // A label filter belongs to one person's label set; switching person clears it.
  const labelId = filter.owner === ownerId ? filter.labelId : undefined;
  const setLabelId = (id: string | undefined) =>
    setFilter({ owner: ownerId, labelId: id });
  const [sort, setSort] = useState<SortMode>("time");
  const groups = useTaskGroups({ ownerId, labelId });
  const labels = useLabels(ownerId);
  const setDone = useSetTaskDone();
  const { isHidden } = usePendingDeletes();
  const del = useDeleteTask();

  const data = groups.data;
  const viewerTz = session.data?.timeZone ?? "UTC";
  const visible = (list: TaskDto[]) =>
    sortTasks(
      list.filter((t) => !isHidden(t)),
      sort,
    );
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
          !readOnly && (
            <>
              <Link
                href="/tasks/new"
                className="hidden h-10 items-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-semibold text-paper min-[880px]:flex"
              >
                <span aria-hidden="true" className="text-lg leading-none">
                  +
                </span>{" "}
                Thêm việc
              </Link>
              <SettingsLink />
            </>
          )
        }
      />
      <ViewSwitch />

      <Link
        href={`/tasks/search${ownerId ? `?owner=${ownerId}` : ""}`}
        className="flex h-11 items-center gap-2 rounded-[10px] border border-hairline bg-surface px-3 text-sm text-ink-muted"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4 4" />
        </svg>
        Tìm việc, ghi chú, nhãn…
      </Link>

      {data && (
        <section
          aria-label="Tiến độ hôm nay"
          className="flex flex-col gap-2 rounded-[10px] border border-hairline bg-surface px-4 py-3"
        >
          <div className="flex items-baseline gap-1">
            <b className="text-[26px] leading-none">{doneToday}</b>
            <span className="text-sm text-ink-muted">
              /{todays.length} việc
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-track">
            <div
              className="h-full rounded-full bg-accent-2 transition-[width] duration-300"
              style={{
                width: `${todays.length ? (doneToday / todays.length) * 100 : 0}%`,
              }}
            />
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {labels.data && labels.data.length > 0 && (
          <div
            className="flex w-full gap-2 overflow-x-auto"
            role="group"
            aria-label="Lọc theo nhãn"
          >
            <button
              type="button"
              className={chip}
              aria-pressed={!labelId}
              onClick={() => setLabelId(undefined)}
            >
              Tất cả
            </button>
            {labels.data.map((l) => (
              <button
                key={l.id}
                type="button"
                className={`${chip} inline-flex items-center gap-1.5`}
                aria-pressed={labelId === l.id}
                onClick={() => setLabelId(l.id)}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ background: labelColor(l.color) }}
                />
                {l.name}
              </button>
            ))}
          </div>
        )}
        <div
          className="ml-auto flex items-center gap-1 text-xs text-ink-muted"
          role="group"
          aria-label="Sắp xếp"
        >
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

      {groups.isPending && (
        <p className="py-6 text-center text-sm text-ink-muted">Đang tải…</p>
      )}
      {groups.isError && (
        <p role="alert" className="py-6 text-center text-sm text-danger">
          Không tải được danh sách việc.
        </p>
      )}
      {empty && (
        <p className="py-10 text-center text-sm text-ink-muted">
          {message("MSG20")}
        </p>
      )}

      {data &&
        sections.map(
          ([title, list]) =>
            (list.length > 0 || (title === "Hôm nay" && !empty)) && (
              <section key={title} aria-label={title}>
                <h2 className="px-1 pb-1 text-[13px] font-semibold text-ink-muted">
                  <span className={title === "Quá hạn" ? "text-danger" : ""}>
                    {title}
                  </span>{" "}
                  · {list.length}
                </h2>
                <ul>
                  {list.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      today={data.todayDate}
                      viewerTimeZone={viewerTz}
                      readOnly={data.readOnly || readOnly}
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

      {!readOnly && (
        <Link
          href="/tasks/new"
          aria-label="Thêm việc"
          className="fixed right-[18px] bottom-[calc(88px+env(safe-area-inset-bottom))] z-10 grid size-14 place-items-center rounded-2xl bg-ink text-3xl leading-none text-paper shadow-lg min-[880px]:hidden"
        >
          +
        </Link>
      )}
      {del.dialog}
    </main>
  );
}
