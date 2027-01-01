"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Firecrackers } from "@/components/new-year/firecrackers";
import { Lights } from "@/components/noel/ornaments";
import { AccountMenu } from "@/components/shell/account-menu";
import { PageHeader } from "@/components/shell/page-header";
import { useSession } from "@/hooks/use-account";
import { useClock } from "@/hooks/use-clock";
import { turnStyle, useCards, type Side } from "@/hooks/use-motion";
import { useLabels, useSetTaskDone, useTaskGroups } from "@/hooks/use-tasks";
import { named } from "@/i18n/named";
import { useTexts } from "@/i18n/use-texts";
import { cutInTwo, localDate, sortTasks, type SortMode } from "@/lib/task-groups";
import type { TaskDto } from "@/server/dtos/task";
import { useDeleteTask } from "./delete-task";
import { PartnerDay } from "./partner-day";
import { usePendingDeletes } from "./pending-deletes";
import { LabelDot } from "./task-bits";
import { TaskDetailPane } from "./task-detail-pane";
import { TaskRow } from "./task-row";
import { ButtonTrim } from "@/components/ui/button-trim";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icons";
import { PillSwitch } from "@/components/ui/pill-switch";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ViewNote, ViewPill, ViewSwitch } from "@/components/shell/view-switch";
import { useViewing } from "@/hooks/use-viewing";

const SORTS: SortMode[] = ["time", "priority"];

/** The rows of a group: they come in one after the other, and glide when one comes, goes or moves. */
function TaskRows({ ids, first, side, className, children }: { ids: string[]; first: number; side: Side; className: string; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  useCards(list, ids, side, true, first);
  return (
    <ul ref={list} className={`relative ${className}`}>
      {children}
    </ul>
  );
}

const chip =
  "inline-flex h-9 flex-none items-center gap-2 rounded-lg border border-outline px-3 text-sm font-medium transition-colors min-[880px]:h-8 duration-150 ease-(--ease) aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper";

/** From this width there is a panel beside the list: the selected task, or the day of the partner (mockup "Hôm nay (web)"). */
const WIDE = "(min-width: 1180px)";
/** Wider than the boards of 1280: the tools in two rows, and the list in two columns (`wide:` in the classes). */
const ROOMY = "(min-width: 1360px)";

/** SC-02 Hôm nay (UC-04); the partner's view is read-only (UC-03). */
export function TaskListScreen() {
  const t = useTexts();
  const session = useSession();
  const { viewing, ownerId, readOnly, partner } = useViewing();
  /** The person shown first; none once the other one was: their rows come from the side, as on Thói quen. */
  const [first, setFirst] = useState<typeof viewing | undefined>(viewing);
  if (first && first !== viewing) setFirst(undefined);
  const side: Side = first ? "below" : readOnly ? "right" : "left";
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
  const now = useClock();
  const visible = (list: TaskDto[]) =>
    sortTasks(
      list.filter((task) => !isHidden(task)),
      sort,
    );
  const sections = data
    ? ([
        ["overdue", visible(data.overdue)],
        ["today", visible(data.today)],
        ["upcoming", visible(data.upcoming)],
      ] as const)
    : [];
  const todays = data ? data.today.filter((task) => !isHidden(task)) : [];
  const doneToday = todays.filter((task) => task.status === "done").length;
  const all = sections.flatMap(([, list]) => list);
  const wide = useMediaQuery(WIDE);
  const roomy = useMediaQuery(ROOMY);
  const computer = useMediaQuery("(min-width: 880px)");
  const [openId, setOpenId] = useState<string>();
  // The picked task while it is listed, else the first one still to do today.
  const open =
    wide && data && !readOnly && !data.readOnly
      ? (all.find((task) => task.id === openId) ??
        sections[1]?.[1].find((task) => task.status === "todo") ??
        all[0])
      : undefined;
  const empty = data && sections.every(([, list]) => list.length === 0);
  // The list of another label is on its way: the one on screen is dimmed meanwhile.
  const waiting = groups.isPlaceholderData;
  // At once, so that the list does not move when it is there.
  const theirs = wide && readOnly && (data || !groups.isError) ? partner : null;

  const shown = sections.filter(([group, list]) => list.length > 0 || (group === "today" && !empty));
  // The groups keep their column while tasks are ticked: they are only divided again when one comes or goes.
  const groupsKey = `${ownerId}|${labelId}|${shown.map(([group]) => group).join()}`;
  const [cut, setCut] = useState({ key: "", at: 0 });
  if (cut.key !== groupsKey) setCut({ key: groupsKey, at: cutInTwo(shown.map(([, list]) => list.length)) });
  const columns = roomy && shown.length > 1 ? [shown.slice(0, cut.at), shown.slice(cut.at)] : [shown];

  const progress = (
    <>
      <Lights done={doneToday} total={todays.length} className="hidden noel:block" />
      <Firecrackers done={doneToday} total={todays.length} className="hidden newyear:block" />
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-track noel:hidden newyear:hidden">
        <div
          className="h-full origin-left animate-[fill-in_440ms_var(--ease)_backwards] rounded-full bg-ink transition-transform duration-300 ease-(--ease)"
          style={{ transform: `scaleX(${todays.length ? doneToday / todays.length : 0})` }}
        />
      </div>
    </>
  );
  const search = (
    <Link
      href={`/tasks/search${ownerId ? `?owner=${ownerId}` : ""}`}
      className={`flex min-w-0 items-center gap-3 rounded-lg border border-hairline bg-surface px-3 text-base text-ink-muted ${roomy ? "h-10 flex-1" : "h-11"}`}
    >
      <Icon name="search" />
      <span className="truncate">{t.tasks.search.field}</span>
    </Link>
  );
  const add = !readOnly && (
    <Link
      href="/tasks/new"
      scroll={false}
      data-changes="add"
      className="relative hidden h-9 flex-none items-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-paper min-[880px]:flex"
    >
      <ButtonTrim />
      <Icon name="plus" size={16} />
      {t.tasks.add}
    </Link>
  );
  // Known before the tasks are, so that what is beside the title stays in its place.
  const today = data?.todayDate ?? localDate(new Date(now), viewerTz);
  const subtitle = data || session.data ? (computer ? t.dates.long(today) : t.dates.underTitle(today)) : "\u00a0";

  return (
    <div className="flex w-full">
      <main className="flex min-w-0 flex-1 flex-col gap-4 px-4 [--top:max(var(--clock)+4px,var(--least-top))] pt-(--top) pb-28 min-[880px]:px-8 min-[880px]:pt-6 min-[880px]:pb-12">
        <div
          className={`flex w-full flex-col gap-4 ${open || theirs || roomy ? "" : "min-[880px]:max-w-[900px]"}`}
        >
          {roomy ? (
            <>
              <div className="flex items-center gap-4">
                <PageHeader title={t.nav.tasks} subtitle={subtitle} />
                <ViewPill compact />
                {search}
                {add}
              </div>
              {!partner && <ViewNote />}
            </>
          ) : (
            <>
              <PageHeader
                title={t.nav.tasks}
                subtitle={subtitle}
                action={
                  !readOnly && (
                    <>
                      {add}
                      <AccountMenu className="grid size-11 flex-none place-items-center min-[880px]:hidden" />
                    </>
                  )
                }
              />
              {theirs ? <ViewPill /> : <ViewSwitch />}
              {search}
              {data && (
                <section aria-label={t.tasks.progress} className="flex items-center gap-3">
                  <div className="text-xl font-medium">
                    {doneToday}
                    <span className="text-sm font-normal text-ink-muted">
                      /{todays.length} {t.tasks.taskWord(todays.length)}
                      {!readOnly && <span className="hidden min-[880px]:inline"> {t.tasks.afterTaskWord}</span>}
                    </span>
                  </div>
                  {progress}
                </section>
              )}
            </>
          )}

          <div className={`flex justify-between gap-3 ${roomy ? "items-start" : "flex-wrap items-center"}`}>
            {labels.data && labels.data.length > 0 && (
              <div
                className="fade-in flex max-w-full gap-2 overflow-x-auto [scrollbar-width:none] min-[880px]:flex-wrap"
                role="group"
                aria-label={t.tasks.byLabel}
              >
                <button
                  type="button"
                  className={chip}
                  aria-pressed={!labelId}
                  onClick={() => setLabelId(undefined)}
                >
                  {t.tasks.allLabels}
                </button>
                {labels.data.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className={chip}
                    aria-pressed={labelId === l.id}
                    onClick={() => setLabelId(l.id)}
                  >
                    <LabelDot color={labelId === l.id ? undefined : l.color} />
                    {l.name}
                  </button>
                ))}
              </div>
            )}
            <div
              className={`flex flex-none items-center gap-2 text-sm text-ink-muted ${roomy ? "ml-auto" : ""}`}
              role="group"
              aria-label={t.tasks.sort}
            >
              <span>{t.tasks.sort}</span>
              <PillSwitch label={t.tasks.order} value={sort} options={named(SORTS, t.tasks.sorts)} onChange={setSort} small />
            </div>
          </div>

          {groups.isPending && (
            <p className="late py-6 text-center text-base text-ink-muted">{t.common.loading}</p>
          )}
          {groups.isError && (
            <p role="alert" className="py-6 text-center text-base text-danger">
              {t.tasks.failed}
            </p>
          )}
          {empty && (
            <EmptyState icon="today" className="rise py-20">
              {t.messages.MSG20}
              {!readOnly && (
                <Link
                  href="/tasks/new"
                  scroll={false}
                  data-changes="add"
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-track px-4 text-sm font-medium text-ink"
                >
                  <Icon name="plus" size={16} />
                  {t.tasks.add}
                </Link>
              )}
            </EmptyState>
          )}

          {data && (
            // The other person's tasks are another list: it comes in anew, from their side.
            <div key={viewing} className={columns.length > 1 ? "grid grid-cols-2 items-start gap-x-8" : "contents"}>
              {columns.map((groups, column) => (
                <div key={column} className={columns.length > 1 ? "flex min-w-0 flex-col gap-4" : "contents"}>
                  {groups.map(([group, list], at) => {
                    const title = t.tasks.groups[group];
                    // The place of this heading among all that comes in, one after the other.
                    const turn = groups.slice(0, at).reduce((n, [, above]) => n + above.length + 1, 0);
                    return (
                      <section key={group} aria-label={title} className={`transition-opacity duration-200 ${waiting ? "opacity-60 delay-150" : ""}`}>
                        {roomy && group === "today" ? (
                          <div className="rise flex min-h-9 items-center gap-2 px-1 pb-1" style={turnStyle(turn)}>
                            <h2 className="text-base font-medium">{title}</h2>
                            {todays.length > 0 && (
                              <>
                                <span className="mr-2 text-sm font-normal whitespace-nowrap text-ink-muted">
                                  <b className="text-lg font-medium text-ink">{doneToday}</b>/{todays.length} {t.tasks.taskWord(todays.length)}
                                </span>
                                {progress}
                              </>
                            )}
                          </div>
                        ) : (
                          <h2
                            className={`rise flex items-center gap-2 px-1 pb-2 text-sm ${group === "overdue" ? "text-danger" : "text-ink-muted"} ${roomy ? "min-h-9" : ""}`}
                            style={turnStyle(turn)}
                          >
                            {group === "overdue" && <Icon name="flag" size={16} />}
                            {title} <span className="font-normal">· {list.length}</span>
                          </h2>
                        )}
                        {roomy && !list.length && (
                          <p className="rise border-t border-hairline px-1 py-3 text-base text-ink-muted" style={turnStyle(turn + 1)}>
                            {labelId ? t.tasks.noneWithLabel : t.tasks.noneToday}
                          </p>
                        )}
                        <TaskRows
                          ids={list.map((task) => task.id)}
                          first={turn + 1}
                          side={side}
                          className={`border-hairline ${roomy && !list.length ? "border-t" : "border-y"}`}
                        >
                          {list.map((task) => (
                            <TaskRow
                              key={task.id}
                              task={task}
                              today={data.todayDate}
                              viewerTimeZone={viewerTz}
                              readOnly={data.readOnly || readOnly}
                              onToggle={(done) => setDone.mutate({ id: task.id, done })}
                              onDelete={() => del.request(task)}
                              selected={open?.id === task.id}
                              column={columns.length > 1}
                              onOpen={(e) => {
                                // Keep "open in a new tab" working.
                                if (!open || e.ctrlKey || e.metaKey || e.shiftKey) return;
                                e.preventDefault();
                                setOpenId(task.id);
                              }}
                            />
                          ))}
                        </TaskRows>
                      </section>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
          {setDone.isError && (
            <p role="alert" className="text-center text-base text-danger">
              {t.messages.MSG21}
            </p>
          )}

          {!readOnly && (
            <Link
              href="/tasks/new"
              scroll={false}
              data-changes="add"
              aria-label={t.tasks.add}
              data-add=""
              className="fixed right-4 bottom-[calc(var(--tab-bar)+12px)] z-10 grid size-14 place-items-center rounded-2xl bg-ink text-paper shadow-float min-[880px]:hidden"
            >
              <ButtonTrim />
              <Icon name="plus" size={24} />
            </Link>
          )}
          {del.dialog}
        </div>
      </main>
      {theirs && <PartnerDay partner={theirs} />}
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
