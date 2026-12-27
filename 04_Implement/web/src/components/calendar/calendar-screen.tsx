"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TitleSky } from "@/components/noel/night-sky";
import { SnowCap } from "@/components/noel/ornaments";
import { AccountMenu } from "@/components/shell/account-menu";
import { SidebarExtra } from "@/components/shell/sidebar-extra";
import { ViewNote, ViewPill, ViewSwitch } from "@/components/shell/view-switch";
import { useDeleteTask } from "@/components/tasks/delete-task";
import { usePendingDeletes } from "@/components/tasks/pending-deletes";
import { Icon } from "@/components/ui/icons";
import { PillSwitch } from "@/components/ui/pill-switch";
import { useSession, useSettings } from "@/hooks/use-account";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useChange } from "@/hooks/use-motion";
import { useCalendar } from "@/hooks/use-tasks";
import { useViewing } from "@/hooks/use-viewing";
import { named } from "@/i18n/named";
import { useTexts } from "@/i18n/use-texts";
import { addDays, addMonths, bucketByDay, monthRange, monthWeeks, taskDay, threeDays, weekDays } from "@/lib/calendar";
import { dateParam } from "@/lib/dates";
import { move } from "@/lib/motion";
import { localDate } from "@/lib/task-groups";
import { DayPanel } from "./day-panel";
import { MiniMonth } from "./mini-month";
import { MonthGrid } from "./month-grid";
import { TaskSummary } from "./task-summary";
import { TimeGrid } from "./time-grid";
import { WideMonth } from "./wide-month";

type View = "month" | "week" | "days";
const VIEWS: View[] = ["month", "week", "days"];
/** Wider than the computer boards (1280), whose month would leave the rest of the window empty. */
const WIDE = "(min-width: 1360px)";

/**
 * The view and the day. They are also written to the address, so that coming back from a task or
 * reloading shows the same days. `null` is the default: the device's usual view, and today.
 */
function useCalendarPlace() {
  const params = useSearchParams();
  // Read once: a form open over the calendar has an address of its own.
  const [place, setPlace] = useState(() => ({
    view: VIEWS.find((v) => v === params.get("view")) ?? null,
    date: dateParam(params.get("date")) ?? null,
  }));
  const go = (to: Partial<{ view: View; date: string | null }>) => {
    const next = { ...place, ...to };
    setPlace(next);
    const query = new URLSearchParams();
    if (next.view) query.set("view", next.view);
    if (next.date) query.set("date", next.date);
    window.history.replaceState(null, "", `/calendar${query.size ? `?${query}` : ""}`);
  };
  return { ...place, go };
}

const title = "text-[30px] font-bold tracking-[-0.02em]";
const todayButton = "inline-flex h-9 items-center gap-1.5 rounded-lg bg-track px-3.5 text-[13px] font-semibold whitespace-nowrap";

/** Shown until the account is known: it decides the time zone, and the device the layout. */
export function CalendarLoading() {
  const t = useTexts();
  return (
    <main className="px-[18px] pt-(--top) min-[880px]:px-9 min-[880px]:pt-7">
      <div className="night-top relative">
        <TitleSky className="-inset-x-[18px]" />
        <h1 className={`${title} leading-[44px] min-[880px]:leading-[1.15]`}>{t.nav.calendar}</h1>
      </div>
    </main>
  );
}

/**
 * SC-06 Lịch (UC-15, UC-16, UC-17) of the person being viewed. Computers: a month with the picked day
 * beside it, or a week; phones: a month with the day under it, a week, or 3 days (their usual view).
 * On wide windows the month has the frame of the week and fills the window.
 */
export function CalendarScreen() {
  const t = useTexts();
  const session = useSession().data;
  const weekStart = useSettings().data?.settings.weekStart ?? 1;
  const phone = !useMediaQuery("(min-width: 880px)");
  const wide = useMediaQuery(WIDE);
  const viewing = useViewing();
  const { isHidden } = usePendingDeletes();
  const place = useCalendarPlace();
  const [openId, setOpenId] = useState<string>();
  /** The kind of view shown before: a month has a screen of its own, so its switch comes anew. */
  const [before, setBefore] = useState<View>();
  const del = useDeleteTask(() => setOpenId(undefined));

  useEffect(() => {
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog[open]") && setOpenId(undefined);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId]);

  const timeZone = session?.timeZone ?? "UTC";
  const today = localDate(new Date(), timeZone);
  const day = place.date ?? today;
  const usual: View = phone ? "days" : "month";
  // A computer has room for the whole week where a phone shows 3 days.
  const view: View = !phone && place.view === "days" ? "week" : (place.view ?? usual);

  const days =
    view === "month" ? monthWeeks(day, weekStart) : view === "week" ? weekDays(day, weekStart) : threeDays(day);
  // Only the wide month also shows the tasks of the days around it.
  const { from, to } = view === "month" && !wide ? monthRange(day) : { from: days[0], to: days[days.length - 1] };
  const calendar = useCalendar({ ownerId: viewing.ownerId, from, to });
  const screen = useRef<HTMLElement>(null);
  // A step to other days, or to the other person, brings them in from where they are. A kind of view rises.
  useChange(`${viewing.viewing} ${view} ${days[0]}`, (was) => {
    const [who, kind, start] = was.split(" ");
    const x = who !== viewing.viewing ? (viewing.readOnly ? 34 : -34) : kind !== view ? 0 : days[0] > start ? 34 : -34;
    const frames = [{ opacity: 0, transform: x ? `translateX(${x}px)` : "translateY(22px)" }, { opacity: 1, transform: "none" }];
    move(screen.current?.querySelector("[data-days]"), frames, { duration: 420 });
  });
  if (!session) return <CalendarLoading />;

  const readOnly = viewing.readOnly || (calendar.data?.readOnly ?? false);
  const tasks = (calendar.data?.tasks ?? []).filter((task) => !isHidden(task));
  const tasksByDay = bucketByDay(tasks, timeZone, from, to);
  const open = tasks.find((task) => task.id === openId && taskDay(task, timeZone) >= from && taskDay(task, timeZone) <= to);

  const views = named(VIEWS, t.calendar.views);
  const go = (to: Parameters<typeof place.go>[0]) => {
    if (to.view && to.view !== view) setBefore(view);
    setOpenId(undefined);
    place.go(to);
  };
  const step = (dir: 1 | -1) =>
    go({ date: view === "month" ? addMonths(day, dir) : addDays(day, dir * days.length) });
  const showDay = (date: string) => go({ view: "month", date });
  const goToday = () => go({ date: null });

  const failed = calendar.isError && (
    <p role="alert" className="text-center text-[14px] text-danger">
      {t.calendar.failed}
    </p>
  );
  const grid = (detail?: React.ReactNode) => (
    <TimeGrid
      days={days}
      today={today}
      tasksByDay={tasksByDay}
      timeZone={timeZone}
      phone={phone}
      openId={open?.id}
      onOpen={setOpenId}
      onPickDay={showDay}
      detail={detail}
    />
  );
  const summary = open && (
    <TaskSummary
      task={open}
      timeZone={timeZone}
      readOnly={readOnly}
      onClose={() => setOpenId(undefined)}
      onDelete={() => del.request(open)}
    />
  );
  const month = wide ? (
    <WideMonth
      day={day}
      days={days}
      today={today}
      weekStart={weekStart}
      tasksByDay={tasksByDay}
      onPick={(date) => go({ date })}
    />
  ) : (
    <MonthGrid
      day={day}
      today={today}
      weekStart={weekStart}
      counts={(date) => tasksByDay[date]?.length ?? 0}
      onPick={(date) => go({ date })}
    />
  );
  const dayPanel = (
    <DayPanel
      key={day}
      date={day}
      tasks={tasksByDay[day] ?? []}
      viewerTimeZone={timeZone}
      readOnly={readOnly}
      loading={calendar.isPending || calendar.isPlaceholderData}
      fill={wide}
    />
  );

  if (view === "month" && phone) {
    const arrow = "-m-3 p-3";
    return (
      <main ref={screen} className="flex flex-col gap-3.5 px-[18px] pt-(--top) pb-8">
        <div className="night-top relative">
          <TitleSky className="-inset-x-[18px]" />
          <h1 className={title}>{t.nav.calendar}</h1>
        </div>
        <ViewSwitch />
        <div className="flex items-center justify-between">
          <PillSwitch label={t.calendar.look} value={view} from={before} options={views} onChange={(v) => go({ view: v })} item="px-2.5 py-[5px]" />
          <div className="flex items-center gap-0.5">
            <button type="button" aria-label={t.calendar.previous.month} onClick={() => step(-1)} className={arrow}>
              <Icon name="back" />
            </button>
            <b aria-live="polite" className="relative px-1 text-[15px] whitespace-nowrap">{t.dates.shortMonth(day)}</b>
            <button type="button" aria-label={t.calendar.next.month} onClick={() => step(1)} className={arrow}>
              <Icon name="chevron" />
            </button>
          </div>
        </div>
        {month}
        {failed}
        <div className="border-t border-hairline pt-2.5">{dayPanel}</div>
      </main>
    );
  }

  if (view === "month" && !wide) {
    const card = "flex min-w-0 flex-[1_1_380px] flex-col gap-3 rounded-[10px] border border-hairline bg-surface p-4";
    return (
      <main ref={screen} className="flex w-full max-w-[1112px] flex-col gap-4 px-9 pt-7 pb-12">
        <h1 className={`${title} leading-[1.15]`}>{t.nav.calendar}</h1>
        <ViewSwitch />
        <div className="flex flex-wrap items-start gap-5">
          <section aria-label={t.calendar.views.month} className={card}>
            <div className="flex items-center justify-between">
              <PillSwitch label={t.calendar.look} value={view} from={before} options={views.slice(0, 2)} onChange={(v) => go({ view: v })} />
              <button type="button" onClick={goToday} className={todayButton}>
                <Icon name="calendar" size={16} />
                {t.common.today}
              </button>
            </div>
            <div className="flex items-center gap-0.5">
              <button type="button" aria-label={t.calendar.previous.month} onClick={() => step(-1)}>
                <Icon name="back" />
              </button>
              <b aria-live="polite" className="flex-1 text-center text-[16px]">{t.dates.month(day)}</b>
              <button type="button" aria-label={t.calendar.next.month} onClick={() => step(1)}>
                <Icon name="chevron" />
              </button>
            </div>
            {month}
            {failed}
          </section>
          <div className={card}>{dayPanel}</div>
        </div>
      </main>
    );
  }

  if (!phone) {
    const arrow = "grid size-9 place-items-center rounded-lg";
    return (
      <main ref={screen} className={`flex min-w-0 flex-col gap-3.5 px-6 pt-6 ${view === "week" ? "pb-8" : "h-(--screen) min-h-[620px] pb-6"}`}>
        {view === "week" && (
          <SidebarExtra>
            <MiniMonth days={days} today={today} weekStart={weekStart} onPick={(date) => go({ date })} />
          </SidebarExtra>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className={`${title} flex-1 leading-[1.15]`}>{t.nav.calendar}</h1>
          <ViewPill compact />
          {!readOnly && (
            <Link
              href={`/tasks/new?date=${day}`}
              scroll={false}
              data-changes="add"
              className="relative inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-[13px] font-semibold text-paper"
            >
              <SnowCap />
              <Icon name="plus" size={16} />
              {t.tasks.add}
            </Link>
          )}
        </div>
        <ViewNote />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={goToday} className={todayButton}>
            {t.common.today}
          </button>
          <button type="button" aria-label={t.calendar.previous[view]} onClick={() => step(-1)} className={arrow}>
            <Icon name="back" />
          </button>
          <button type="button" aria-label={t.calendar.next[view]} onClick={() => step(1)} className={arrow}>
            <Icon name="chevron" />
          </button>
          <b aria-live="polite" className="flex-1 text-[18px] whitespace-nowrap">
            {view === "week" ? t.dates.range(from, to) : t.dates.month(day)}
          </b>
          <PillSwitch label={t.calendar.look} value={view} from={before} options={views.slice(0, 2)} onChange={(v) => go({ view: v })} item="px-[13px] py-1.5" raised />
        </div>
        {failed}
        {view === "week" ? (
          <div className="overflow-x-auto">
            <div className="min-w-[760px] pt-1">{grid(summary)}</div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 gap-5">
            {month}
            <div className="w-[clamp(360px,27vw,480px)] flex-none rounded-[10px] border border-hairline bg-surface p-4">{dayPanel}</div>
          </div>
        )}
        {del.dialog}
      </main>
    );
  }

  const arrow = "grid h-9 w-11 place-items-center";
  return (
    // The hours scroll inside the screen, between the header and the tab bar.
    <main ref={screen} className="flex h-[calc(var(--screen)-var(--tab-bar))] flex-col">
      <div className="flex flex-col gap-2.5 px-3.5 pt-(--top) pb-2">
        <div className="night-top relative flex items-center">
          <TitleSky className="-inset-x-3.5" />
          <h1 className={`${title} flex-1 leading-[1.15]`}>{t.nav.calendar}</h1>
          <AccountMenu className="grid size-11 flex-none place-items-center" />
        </div>
        <ViewPill compact />
        <ViewNote />
        <div className="flex items-center justify-between">
          <PillSwitch label={t.calendar.look} value={view} from={before} options={views} onChange={(v) => go({ view: v })} item="px-[13px] py-1.5" raised />
          <button type="button" onClick={goToday} className={todayButton}>
            {t.common.today}
          </button>
        </div>
        <div className="flex items-center">
          <button type="button" aria-label={t.calendar.previous[view]} onClick={() => step(-1)} className={arrow}>
            <Icon name="back" />
          </button>
          <b aria-live="polite" className="flex-1 text-center text-[16px]">{t.dates.range(from, to)}</b>
          <button type="button" aria-label={t.calendar.next[view]} onClick={() => step(1)} className={arrow}>
            <Icon name="chevron" />
          </button>
        </div>
      </div>
      {failed}
      <div className="min-h-0 flex-1 overflow-y-auto pr-1 pb-4 pl-1.5">{grid()}</div>

      {summary ? (
        <section
          aria-label={t.tasks.details}
          className="rise fixed inset-x-0 bottom-0 z-20 rounded-t-[20px] bg-popover px-[18px] pt-[22px] pb-[max(30px,env(safe-area-inset-bottom))] shadow-[0_-12px_36px_-10px_color-mix(in_srgb,var(--shade)_45%,transparent)]"
        >
          {summary}
        </section>
      ) : (
        !readOnly && (
          <Link
            href={`/tasks/new?date=${day}`}
            scroll={false}
            data-changes="add"
            aria-label={t.tasks.add}
            className="fixed right-[18px] bottom-[calc(var(--tab-bar)+10px)] z-10 grid size-14 place-items-center rounded-2xl bg-ink text-paper shadow-[0_8px_24px_-10px_color-mix(in_srgb,var(--shade)_60%,transparent)]"
          >
            <SnowCap />
            <Icon name="plus" size={26} />
          </Link>
        )
      )}
      {del.dialog}
    </main>
  );
}
