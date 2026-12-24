import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays } from "@/lib/calendar";
import { startOfDay } from "@/lib/dates";
import { byDay, focusShares } from "@/lib/focus-history";
import { recentDays } from "@/lib/habits";
import { barRanges, daysIn, dayStreak, NO_LABEL, previousRange, summarize } from "@/lib/statistics";
import { localDate } from "@/lib/task-groups";
import type { CompareDto, DayRange, LabelFocusDto, LabelTaskDto, StatisticsDto, StatSpan } from "@/server/dtos/statistics";
import type { LabelDto, Priority, TaskStatus } from "@/server/dtos/task";
import { allRows } from "@/server/persistence/all-rows";
import { NotFoundError } from "@/shared/errors/app-errors";
import type { LabelQuery, StatisticsQuery } from "@/shared/statistics-schema";

interface PersonRow {
  id: string;
  time_zone: string;
}

interface DoneRow {
  completed_at: string;
  is_on_time: boolean | null;
  label_id: string | null;
}

interface FocusRow {
  started_at: string;
  duration_minutes: number;
  task_id: string | null;
  task: { label_id: string | null } | null;
}

interface LabelTaskRow {
  id: string;
  title: string;
  priority: Priority;
  due_date: string;
  completed_at: string;
  is_on_time: boolean | null;
  focus_seconds: number;
  label: LabelDto | null;
}

interface LabelFocusRow {
  started_at: string;
  duration_minutes: number;
  task_id: string | null;
  task: { id: string; title: string; priority: Priority; status: TaskStatus; series_id: string | null; label: LabelDto | null } | null;
}

/** Days are looked up this many completed tasks at a time. */
const STREAK_PAGE = 500;

/** Midnight before the first day and after the last one. */
const instants = ({ from, to }: DayRange, zone: string) =>
  [from, addDays(to, 1)].map((date) => startOfDay(date, zone).toISOString());

/** Statistics of tasks and focus time (SDD 4.2.14). RLS has already removed the partner's private tasks (BR-33). */
export class StatisticsService {
  constructor(private readonly db: SupabaseClient) {}

  /** UC-33: the days are the owner's. */
  async getStatistics(userId: string, { ownerId = userId, ...span }: StatisticsQuery): Promise<StatisticsDto> {
    const [owner, weekStart] = await Promise.all([this.person(ownerId), this.weekStart(userId)]);
    return this.statisticsOf(owner, span, localDate(new Date(), owner.time_zone), weekStart);
  }

  /** UC-34: the same dates for both, so that the bars stand side by side; each day begins in the zone of its owner. */
  async compare(userId: string, { ownerId, ...span }: StatisticsQuery): Promise<CompareDto> {
    const [people, weekStart] = await Promise.all([this.people(), this.weekStart(userId)]);
    const viewer = people.find((p) => p.id === userId);
    const other = people.find((p) => p.id !== userId);
    if (!viewer || !other || (ownerId && ownerId !== other.id)) throw new NotFoundError();
    const today = localDate(new Date(), viewer.time_zone);
    const [me, partner] = await Promise.all([viewer, other].map((person) => this.statisticsOf(person, span, today, weekStart)));
    return { me, partner };
  }

  /** The completed tasks behind a label, the last one first. The days are the owner's. */
  async getCompleted(userId: string, { ownerId = userId, labels, ...range }: LabelQuery): Promise<LabelTaskDto[]> {
    const { id, time_zone: zone } = await this.person(ownerId);
    const [begin, end] = instants(range, zone);
    const rows = await allRows<LabelTaskRow>((first, last) => {
      const tasks = this.db
        .from("tasks")
        .select("id, title, priority, due_date, completed_at, is_on_time, focus_seconds, label:labels(id, name, color)")
        .eq("owner_id", id)
        .eq("status", "done")
        .gte("completed_at", begin)
        .lt("completed_at", end);
      return (labels === NO_LABEL ? tasks.is("label_id", null) : tasks.in("label_id", labels))
        .order("completed_at", { ascending: false })
        .order("id")
        .range(first, last)
        .returns<LabelTaskRow[]>();
    });
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      priority: row.priority,
      label: row.label,
      completedAt: new Date(row.completed_at).toISOString(),
      // The due day can have been changed since.
      daysLate: row.is_on_time ? 0 : Math.max(1, daysIn({ from: row.due_date, to: localDate(new Date(row.completed_at), zone) }) - 1),
      focusMinutes: Math.round(row.focus_seconds / 60),
    }));
  }

  /** Where the focus time behind a label went: the task with the most first, then the time without a task. */
  async getFocus(userId: string, { ownerId = userId, labels, ...range }: LabelQuery): Promise<LabelFocusDto[]> {
    const { id, time_zone: zone } = await this.person(ownerId);
    const [begin, end] = instants(range, zone);
    const task = `task:tasks${labels === NO_LABEL ? "" : "!inner"}(id, title, priority, status, series_id, label:labels(id, name, color))`;
    const rows = await allRows<LabelFocusRow>((first, last) => {
      const sessions = this.db
        .from("timer_sessions")
        .select(`started_at, duration_minutes, task_id, ${task}`)
        .eq("owner_id", id)
        .eq("status", "completed")
        .in("session_type", ["focus", "custom"])
        .gte("started_at", begin)
        .lt("started_at", end);
      return (labels === NO_LABEL ? sessions : sessions.in("task.label_id", labels))
        .order("started_at", { ascending: false })
        .order("id")
        .range(first, last)
        .returns<LabelFocusRow[]>();
    });
    const sessions = rows
      // A task that cannot be read is a private one of the partner.
      .filter((row) => labels !== NO_LABEL || (row.task ? !row.task.label : !row.task_id))
      .map(({ started_at, duration_minutes, task }) => ({
        startedAt: started_at,
        minutes: duration_minutes,
        task: task && {
          id: task.id,
          title: task.title,
          priority: task.priority,
          isDone: task.status === "done",
          seriesId: task.series_id,
          label: task.label,
        },
      }));
    return focusShares(sessions).map((share) => ({
      task: share.task,
      minutes: share.minutes,
      sessions: share.sessions.length,
      days: byDay(share.sessions, zone).length,
    }));
  }

  /** The caller and their partner. */
  private async people(): Promise<PersonRow[]> {
    const { data, error } = await this.db.from("users").select("id, time_zone").returns<PersonRow[]>();
    if (error) throw error;
    return data;
  }

  private async person(id: string): Promise<PersonRow> {
    const person = (await this.people()).find((p) => p.id === id);
    // Neither the caller nor their partner (RLS).
    if (!person) throw new NotFoundError();
    return person;
  }

  /** The first weekday of the person looking. */
  private async weekStart(userId: string): Promise<number> {
    const { data, error } = await this.db.from("settings").select("week_start").eq("user_id", userId).maybeSingle<{ week_start: number }>();
    if (error) throw error;
    return data?.week_start ?? 1;
  }

  private async statisticsOf({ id, time_zone: zone }: PersonRow, span: StatSpan, today: string, weekStart: number): Promise<StatisticsDto> {
    const { ranges, ...shown } = barRanges(span, today, weekStart);
    const [begin, end] = instants(shown, zone);
    const [previousBegin, previousEnd] = instants(previousRange(span, today), zone);
    const [labels, tasks, sessions, tasksBefore, focusBefore, days] = await Promise.all([
      this.db.from("labels").select("id, name, color").eq("owner_id", id).order("created_at").order("id").returns<LabelDto[]>(),
      allRows<DoneRow>((first, last) =>
        this.db
          .from("tasks")
          .select("completed_at, is_on_time, label_id")
          .eq("owner_id", id)
          .eq("status", "done")
          .gte("completed_at", begin)
          .lt("completed_at", end)
          .order("completed_at")
          .order("id")
          .range(first, last)
          .returns<DoneRow[]>(),
      ),
      allRows<FocusRow>((first, last) =>
        this.db
          .from("timer_sessions")
          .select("started_at, duration_minutes, task_id, task:tasks(label_id)")
          .eq("owner_id", id)
          .eq("status", "completed")
          .in("session_type", ["focus", "custom"])
          .gte("started_at", begin)
          .lt("started_at", end)
          .order("started_at")
          .order("id")
          .range(first, last)
          .returns<FocusRow[]>(),
      ),
      this.db
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", id)
        .eq("status", "done")
        .gte("completed_at", previousBegin)
        .lt("completed_at", previousEnd),
      allRows<Pick<FocusRow, "duration_minutes">>((first, last) =>
        this.db
          .from("timer_sessions")
          .select("duration_minutes")
          .eq("owner_id", id)
          .eq("status", "completed")
          .in("session_type", ["focus", "custom"])
          .gte("started_at", previousBegin)
          .lt("started_at", previousEnd)
          .order("id")
          .range(first, last)
          .returns<Pick<FocusRow, "duration_minutes">[]>(),
      ),
      this.taskDays(id, zone),
    ]);
    if (labels.error) throw labels.error;
    if (tasksBefore.error) throw tasksBefore.error;
    const summary = summarize(
      ranges,
      zone,
      labels.data,
      tasks.map((t) => ({ completedAt: t.completed_at, isOnTime: t.is_on_time === true, labelId: t.label_id })),
      sessions.map((s) => ({
        startedAt: s.started_at,
        minutes: s.duration_minutes,
        labelId: s.task?.label_id ?? null,
        // RLS keeps the partner's private tasks back, so the session has a task that cannot be read.
        isPrivate: !s.task && !!s.task_id,
      })),
    );
    return {
      ...shown,
      ...summary,
      ...days,
      completedChange: summary.completed - (tasksBefore.count ?? 0),
      focusChange: summary.focusMinutes - focusBefore.reduce((sum, s) => sum + s.duration_minutes, 0),
    };
  }

  /** BR-32, SDD 5.2.5. Reads back over the days of the chain, and on as long as they follow each other. */
  private async taskDays(ownerId: string, zone: string): Promise<Pick<StatisticsDto, "today" | "dayStreak" | "recentDays">> {
    const today = localDate(new Date(), zone);
    const days = new Set<string>();
    for (let first = 0; ; first += STREAK_PAGE) {
      const { data, error } = await this.db
        .from("tasks")
        .select("completed_at")
        .eq("owner_id", ownerId)
        .eq("status", "done")
        .order("completed_at", { ascending: false })
        .order("id")
        .range(first, first + STREAK_PAGE - 1)
        .returns<Pick<DoneRow, "completed_at">[]>();
      if (error) throw error;
      for (const row of data) days.add(localDate(new Date(row.completed_at), zone));
      const streak = dayStreak(days, today);
      const all = [...days].sort();
      const recent = recentDays(all, today);
      // A day that was read and is not in the streak lies behind a gap; one that is not recent, before the chain.
      if (data.length < STREAK_PAGE || (streak < all.length && recent.length < all.length)) {
        return { today, dayStreak: streak, recentDays: recent };
      }
    }
  }
}
