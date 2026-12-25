"use client";

import Link from "next/link";
import { useState } from "react";
import { AccountMenu } from "@/components/shell/account-menu";
import { Lights, SnowCap } from "@/components/noel/ornaments";
import { PageHeader } from "@/components/shell/page-header";
import { message } from "@/constants/messages";
import { useSession } from "@/hooks/use-account";
import { useLabels, useSetTaskDone, useTaskGroups } from "@/hooks/use-tasks";
import { sortTasks, type SortMode } from "@/lib/task-groups";
import type { TaskDto } from "@/server/dtos/task";
import { useDeleteTask } from "./delete-task";
import { usePendingDeletes } from "./pending-deletes";
import { labelStroke, longDate } from "./task-format";
import { TaskDetailPane } from "./task-detail-pane";
import { TaskRow } from "./task-row";
import { Icon } from "@/components/ui/icons";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ViewSwitch } from "@/components/shell/view-switch";
import { useViewing } from "@/hooks/use-viewing";

const chip =
  "inline-flex h-[33px] flex-none items-center gap-[5px] rounded-full border border-outline px-3 text-[13px] font-medium transition-colors duration-150 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper";

/** From this width the selected task shows beside the list (mockup "Hôm nay (web)"). */
const WIDE = "(min-width: 1180px)";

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
  const all = sections.flatMap(([, list]) => list);
  const wide = useMediaQuery(WIDE);
  const [openId, setOpenId] = useState<string>();
  // The picked task while it is listed, else the first one still to do today.
  const open =
    wide && data && !readOnly && !data.readOnly
      ? (all.find((t) => t.id === openId) ??
        sections[1]?.[1].find((t) => t.status === "todo") ??
        all[0])
      : undefined;
  const empty = data && sections.every(([, list]) => list.length === 0);

  return (
    <div className="flex w-full">
      <main className="flex min-w-0 flex-1 flex-col gap-3.5 px-[18px] pt-12 pb-28 min-[880px]:gap-4 min-[880px]:px-9 min-[880px]:pt-7 min-[880px]:pb-12">
        <div
          className={`flex w-full flex-col gap-3.5 min-[880px]:gap-4 ${open ? "" : "min-[880px]:max-w-[900px]"}`}
        >
          <PageHeader
            title="Hôm nay"
            subtitle={data ? longDate(data.todayDate) : "\u00a0"}
            action={
              !readOnly && (
                <>
                  <Link
                    href="/tasks/new"
                    scroll={false}
                    className="relative hidden h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-[13px] font-semibold text-paper min-[880px]:flex"
                  >
                    <SnowCap />
                    <Icon name="plus" size={16} />
                    Thêm việc
                  </Link>
                  <AccountMenu className="grid size-11 flex-none place-items-center min-[880px]:hidden" />
                </>
              )
            }
          />
          <ViewSwitch />

          <Link
            href={`/tasks/search${ownerId ? `?owner=${ownerId}` : ""}`}
            className="flex h-11 items-center gap-2.5 rounded-lg border border-hairline bg-surface px-3 text-sm text-ink-muted"
          >
            <Icon name="search" size={18} />
            Tìm việc, ghi chú, nhãn…
          </Link>

          {data && (
            <section
              aria-label="Tiến độ hôm nay"
              className="flex items-center gap-3"
            >
              <div className="text-[22px] leading-[1.45] font-bold">
                {doneToday}
                <span className="text-sm font-medium text-ink-muted">
                  /{todays.length} việc
                  {!readOnly && (
                    <span className="hidden min-[880px]:inline"> hôm nay</span>
                  )}
                </span>
              </div>
              <Lights done={doneToday} total={todays.length} className="hidden noel:block" />
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-track noel:hidden">
                <div
                  className="h-full rounded-full bg-ink transition-[width] duration-300"
                  style={{
                    width: `${todays.length ? (doneToday / todays.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </section>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {labels.data && labels.data.length > 0 && (
              <div
                className="flex max-w-full gap-2 overflow-x-auto [scrollbar-width:none] min-[880px]:flex-wrap"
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
                    className={chip}
                    aria-pressed={labelId === l.id}
                    onClick={() => setLabelId(l.id)}
                  >
                    <Icon
                      name="tag"
                      size={13}
                      stroke={labelStroke(l.color)}
                      strokeWidth={2.2}
                    />
                    {l.name}
                  </button>
                ))}
              </div>
            )}
            <div
              className="flex items-center gap-2 text-[13px] text-ink-muted"
              role="group"
              aria-label="Sắp xếp"
            >
              <span>Sắp xếp</span>
              <div className="inline-flex rounded-full bg-track p-[3px]">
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
                    className="rounded-full px-2.5 py-1 aria-pressed:bg-paper aria-pressed:font-semibold aria-pressed:text-ink"
                  >
                    {text}
                  </button>
                ))}
              </div>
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
                    <h2
                      className={`flex items-center gap-1.5 px-1 pb-1.5 text-[13px] font-semibold ${title === "Quá hạn" ? "text-danger" : "text-ink-muted"}`}
                    >
                      {title === "Quá hạn" && <Icon name="flag" size={14} />}
                      {title}{" "}
                      <span className="font-medium">· {list.length}</span>
                    </h2>
                    <ul className="border-y border-hairline">
                      {list.map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          today={data.todayDate}
                          viewerTimeZone={viewerTz}
                          readOnly={data.readOnly || readOnly}
                          onToggle={(done) =>
                            setDone.mutate({ id: task.id, done })
                          }
                          onDelete={() => del.request(task)}
                          selected={open?.id === task.id}
                          onOpen={(e) => {
                            // Keep "open in a new tab" working.
                            if (!open || e.ctrlKey || e.metaKey || e.shiftKey)
                              return;
                            e.preventDefault();
                            setOpenId(task.id);
                          }}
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
              scroll={false}
              aria-label="Thêm việc"
              className="fixed right-[18px] bottom-[calc(var(--tab-bar)+6px)] z-10 grid size-14 place-items-center rounded-2xl bg-ink text-paper shadow-[0_8px_24px_-10px_color-mix(in_srgb,var(--shade)_60%,transparent)] min-[880px]:hidden"
            >
              <SnowCap />
              <Icon name="plus" size={26} strokeWidth={2.2} />
            </Link>
          )}
          {del.dialog}
        </div>
      </main>
      {open && (
        <TaskDetailPane
          key={open.id}
          task={open}
          viewerTimeZone={viewerTz}
          onToggle={(done) => setDone.mutate({ id: open.id, done })}
          onDelete={() => del.request(open)}
        />
      )}
    </div>
  );
}
