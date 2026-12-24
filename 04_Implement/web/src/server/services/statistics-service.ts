import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays } from "@/lib/calendar";
import { startOfDay } from "@/lib/dates";
import { recentDays } from "@/lib/habits";
import { barDates, dayStreak, previousRange, summarize } from "@/lib/statistics";
import { localDate } from "@/lib/task-groups";
import type { CompareDto, StatisticsDto, StatPeriod } from "@/server/dtos/statistics";
import type { LabelDto } from "@/server/dtos/task";
import { allRows } from "@/server/persistence/all-rows";
import { NotFoundError } from "@/shared/errors/app-errors";
import type { StatisticsQuery } from "@/shared/statistics-schema";

interface PersonRow {
  id: string;
  time_zone: string;
}

interface DoneRow {
  completed_at: string;
  is_on_time: boolean | null;
  label: LabelDto | null;
}

interface FocusRow {
  started_at: string;
  duration_minutes: number;
  task_id: string | null;
  task: { label: LabelDto | null } | null;
}

/** Days are looked up this many completed tasks at a time. */
const STREAK_PAGE = 500;

/** Statistics of tasks and focus time (SDD 4.2.14). RLS has already removed the partner's private tasks (BR-33). */
export class StatisticsService {
  constructor(private readonly db: SupabaseClient) {}

  /** UC-33: the days are the owner's. */
  async getStatistics(userId: string, { ownerId = userId, period }: StatisticsQuery): Promise<StatisticsDto> {
    const owner = (await this.people()).find((p) => p.id === ownerId);
    // Neither the caller nor their partner (RLS).
    if (!owner) throw new NotFoundError();
    return this.statisticsOf(owner, period, localDate(new Date(), owner.time_zone));
  }

  /** UC-34: the same dates for both, so that the bars stand side by side; each day begins in the zone of its owner. */
  async compare(userId: string, { ownerId, period }: StatisticsQuery): Promise<CompareDto> {
    const people = await this.people();
    const viewer = people.find((p) => p.id === userId);
    const other = people.find((p) => p.id !== userId);
    if (!viewer || !other || (ownerId && ownerId !== other.id)) throw new NotFoundError();
    const today = localDate(new Date(), viewer.time_zone);
    const [me, partner] = await Promise.all([viewer, other].map((person) => this.statisticsOf(person, period, today)));
    return { me, partner };
  }

  /** The caller and their partner. */
  private async people(): Promise<PersonRow[]> {
    const { data, error } = await this.db.from("users").select("id, time_zone").returns<PersonRow[]>();
    if (error) throw error;
    return data;
  }

  private async statisticsOf({ id, time_zone: zone }: PersonRow, period: StatPeriod, today: string): Promise<StatisticsDto> {
    const dates = barDates(period, today);
    const previous = previousRange(period, today);
    const midnight = (date: string) => startOfDay(date, zone).toISOString();
    const [begin, end] = [midnight(dates[0]), midnight(addDays(today, 1))];
    const [previousBegin, previousEnd] = [midnight(previous.from), midnight(addDays(previous.to, 1))];
    const [tasks, sessions, tasksBefore, focusBefore, days] = await Promise.all([
      allRows<DoneRow>((first, last) =>
        this.db
          .from("tasks")
          .select("completed_at, is_on_time, label:labels(id, name, color)")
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
          .select("started_at, duration_minutes, task_id, task:tasks(label:labels(id, name, color))")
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
    if (tasksBefore.error) throw tasksBefore.error;
    const summary = summarize(
      dates,
      zone,
      tasks.map((t) => ({ completedAt: t.completed_at, isOnTime: t.is_on_time === true, label: t.label })),
      sessions.map((s) => ({
        startedAt: s.started_at,
        minutes: s.duration_minutes,
        label: s.task?.label ?? null,
        // RLS keeps the partner's private tasks back, so the session has a task that cannot be read.
        isPrivate: !s.task && !!s.task_id,
      })),
    );
    return {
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
