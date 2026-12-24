import "server-only";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { addDays, monthRange } from "@/lib/calendar";
import { completionRate, doneDays, recentDays, streaks, weeklyDone } from "@/lib/habits";
import { localDate } from "@/lib/task-groups";
import type { ExportDataDto } from "@/server/dtos/export";
import type { HabitDetailDto, HabitDto, HabitListDto } from "@/server/dtos/habit";
import { ForbiddenError, NotFoundError, ValidationError } from "@/shared/errors/app-errors";
import type { CheckInRequest, HabitColor, HabitIcon, HabitRequest } from "@/shared/habit-schema";

/** A habit with all its days (view `habit_history`). */
interface HabitRow {
  id: string;
  owner_id: string;
  name: string;
  icon: HabitIcon;
  color: HabitColor;
  weekdays: number[];
  daily_target: number;
  unit: string | null;
  reminder_time: string | null;
  start_date: string;
  is_archived: boolean;
  logs: Record<string, number>;
}

const COLUMNS =
  "id, owner_id, name, icon, color, weekdays, daily_target, unit, reminder_time, start_date, is_archived, logs";

const rule = (row: HabitRow) => ({ weekdays: row.weekdays, dailyTarget: row.daily_target, startDate: row.start_date });

/** Without the recent days: an export has all of them. */
function toExport(row: HabitRow, today: string, done: string[]): ExportDataDto["habits"][number] {
  const { current, longest } = streaks(rule(row), done, today);
  const todayCount = row.logs[today] ?? 0;
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    weekdays: row.weekdays,
    dailyTarget: row.daily_target,
    unit: row.unit,
    reminderTime: row.reminder_time?.slice(0, 5) ?? null,
    startDate: row.start_date,
    isArchived: row.is_archived,
    todayCount,
    isDoneToday: todayCount >= row.daily_target,
    currentStreak: current,
    longestStreak: longest,
  };
}

function toDto(row: HabitRow, today: string): HabitDto {
  const done = doneDays(rule(row), row.logs, today);
  return { ...toExport(row, today, done), recentDays: recentDays(done, today) };
}

function toRow(req: HabitRequest) {
  return {
    name: req.name,
    icon: req.icon,
    color: req.color,
    weekdays: req.weekdays,
    daily_target: req.dailyTarget,
    unit: req.unit,
    reminder_time: req.reminderTime,
    start_date: req.startDate,
  };
}

/** Habits and check-ins (SDD 4.2.12, 4.2.13). Writes rely on RLS: own rows only. */
export class HabitService {
  constructor(private readonly db: SupabaseClient) {}

  /** Today of the caller and of their partner, each in their own zone (BR-28). */
  private async todays(): Promise<Map<string, string>> {
    const { data, error } = await this.db.from("users").select("id, time_zone").returns<{ id: string; time_zone: string }[]>();
    if (error) throw error;
    const now = new Date();
    return new Map(data.map((u) => [u.id, localDate(now, u.time_zone)]));
  }

  private async read(id: string): Promise<{ row: HabitRow; today: string }> {
    const [habit, todays] = await Promise.all([
      this.db.from("habit_history").select(COLUMNS).eq("id", id).maybeSingle<HabitRow>(),
      this.todays(),
    ]);
    if (habit.error) throw habit.error;
    if (!habit.data) throw new NotFoundError();
    return { row: habit.data, today: todays.get(habit.data.owner_id)! };
  }

  private async getHabit(id: string): Promise<HabitDto> {
    const { row, today } = await this.read(id);
    return toDto(row, today);
  }

  /** UC-26. */
  async listHabits(userId: string, ownerId = userId): Promise<HabitListDto> {
    const [habits, todays] = await Promise.all([
      this.db.from("habit_history").select(COLUMNS).eq("owner_id", ownerId).order("created_at").returns<HabitRow[]>(),
      this.todays(),
    ]);
    if (habits.error) throw habits.error;
    const today = todays.get(ownerId);
    // Neither the caller nor their partner (RLS).
    if (!today) throw new NotFoundError();
    return { habits: habits.data.map((row) => toDto(row, today)), today, readOnly: ownerId !== userId };
  }

  /** Every habit of the caller with all its days, for the export (UC-37). */
  async getAll(userId: string): Promise<{ habits: ExportDataDto["habits"]; logs: ExportDataDto["habitLogs"] }> {
    const [habits, todays] = await Promise.all([
      this.db.from("habit_history").select(COLUMNS).eq("owner_id", userId).order("created_at").returns<HabitRow[]>(),
      this.todays(),
    ]);
    if (habits.error) throw habits.error;
    return {
      habits: habits.data.map((row) => {
        const today = todays.get(userId)!;
        return toExport(row, today, doneDays(rule(row), row.logs, today));
      }),
      logs: habits.data.flatMap((row) =>
        Object.entries(row.logs)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, count]) => ({ habitId: row.id, date, count })),
      ),
    };
  }

  /** UC-29. `month` is yyyy-MM, the owner's current one by default. The weeks are the viewer's. */
  async getDetail(userId: string, id: string, month?: string): Promise<HabitDetailDto> {
    const [{ row, today }, settings] = await Promise.all([
      this.read(id),
      this.db.from("settings").select("week_start").eq("user_id", userId).maybeSingle<{ week_start: number }>(),
    ]);
    if (settings.error) throw settings.error;
    const done = doneDays(rule(row), row.logs, today);
    const shown = monthRange(`${month ?? today.slice(0, 7)}-01`);
    const [first, last] = [addDays(shown.from, -1), addDays(shown.to, 1)];
    return {
      habit: toDto(row, today),
      completionRate: completionRate(rule(row), done, today),
      monthLogs: Object.entries(row.logs)
        .filter(([date]) => date >= first && date <= last)
        .map(([date, count]) => ({ date, count })),
      weeklyChart: weeklyDone(done, today, settings.data?.week_start ?? 1),
      today,
      readOnly: row.owner_id !== userId,
    };
  }

  /** UC-27. */
  async createHabit(req: HabitRequest): Promise<HabitDto> {
    const { data, error } = await this.db.from("habits").insert(toRow(req)).select("id").single<{ id: string }>();
    if (error) rethrow(error);
    return this.getHabit(data.id);
  }

  async updateHabit(id: string, req: HabitRequest): Promise<HabitDto> {
    await this.changed(id, await this.db.from("habits").update(toRow(req)).eq("id", id).select("id"));
    return this.getHabit(id);
  }

  /** UC-28, UC-30: adds checks to a day, or takes them back. */
  async checkIn(id: string, req: CheckInRequest): Promise<HabitDto> {
    const { data, error } = await this.db.rpc("check_in_habit", { p_id: id, p_date: req.date, p_delta: req.delta });
    if (error) rethrow(error);
    const { status } = data as { status: "ok" | "refused" | "not_found" };
    if (status === "not_found") await this.refuse(id);
    // Archived, before the start date, or not a day of the owner yet (BR-30).
    if (status === "refused") throw new ValidationError({ date: "REFUSED" }, "REFUSED");
    return this.getHabit(id);
  }

  /** UC-31. */
  async setArchived(id: string, archived: boolean): Promise<void> {
    await this.changed(id, await this.db.from("habits").update({ is_archived: archived }).eq("id", id).select("id"));
  }

  /** UC-32: the checks go with the habit. */
  async deleteHabit(id: string): Promise<void> {
    await this.changed(id, await this.db.from("habits").delete().eq("id", id).select("id"));
  }

  private async changed(id: string, { data, error }: { data: { id: string }[] | null; error: PostgrestError | null }): Promise<void> {
    if (error) rethrow(error);
    if (!data?.length) await this.refuse(id);
  }

  /** A habit the caller can read but not change is the partner's (MSG18). */
  private async refuse(id: string): Promise<never> {
    const { data } = await this.db.from("habits").select("id").eq("id", id).maybeSingle();
    throw data ? new ForbiddenError() : new NotFoundError();
  }
}

function rethrow(error: PostgrestError): never {
  if (error.code === "23514" || error.code === "22P02") throw new ValidationError({});
  throw error;
}
