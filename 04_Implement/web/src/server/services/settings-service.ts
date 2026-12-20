import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Settings, SettingsDto } from "@/server/dtos/session";
import type { UpdateSettingsRequest } from "@/shared/settings-schema";
import { NotFoundError } from "@/shared/errors/app-errors";

interface SettingsRow {
  palette: Settings["palette"];
  week_start: number;
  default_lead_minutes: number | null;
  all_day_reminder_time: string;
  pomodoro_minutes: number;
  short_break_minutes: number;
  long_break_minutes: number;
  auto_start_next: boolean;
}

const COLUMNS =
  "palette, week_start, default_lead_minutes, all_day_reminder_time, pomodoro_minutes, short_break_minutes, long_break_minutes, auto_start_next";

function toSettings(row: SettingsRow): Settings {
  return {
    palette: row.palette,
    weekStart: row.week_start,
    defaultLeadMinutes: row.default_lead_minutes,
    allDayReminderTime: row.all_day_reminder_time.slice(0, 5),
    pomodoroMinutes: row.pomodoro_minutes,
    shortBreakMinutes: row.short_break_minutes,
    longBreakMinutes: row.long_break_minutes,
    autoStartNext: row.auto_start_next,
  };
}

/** Personal settings (SDD 4.2.15). RLS limits every query to the caller's row. */
export class SettingsService {
  constructor(private readonly db: SupabaseClient) {}

  async getSettings(userId: string): Promise<SettingsDto> {
    const [settings, user] = await Promise.all([
      this.db.from("settings").select(COLUMNS).eq("user_id", userId).maybeSingle<SettingsRow>(),
      this.db.from("users").select("time_zone").eq("id", userId).maybeSingle<{ time_zone: string }>(),
    ]);
    if (settings.error) throw settings.error;
    if (user.error) throw user.error;
    if (!settings.data || !user.data) throw new NotFoundError();
    return { settings: toSettings(settings.data), timeZone: user.data.time_zone };
  }

  /**
   * Saves the given values. A new time zone or all-day reminder time will
   * recompute unsent reminders once reminders exist (M6, BR-08, BR-21).
   */
  async updateSettings(userId: string, request: UpdateSettingsRequest): Promise<SettingsDto> {
    const { timeZone, ...rest } = request;
    const patch: Partial<SettingsRow> = {};
    if (rest.palette !== undefined) patch.palette = rest.palette;
    if (rest.weekStart !== undefined) patch.week_start = rest.weekStart;
    if (rest.defaultLeadMinutes !== undefined) patch.default_lead_minutes = rest.defaultLeadMinutes;
    if (rest.allDayReminderTime !== undefined) patch.all_day_reminder_time = rest.allDayReminderTime;
    if (rest.pomodoroMinutes !== undefined) patch.pomodoro_minutes = rest.pomodoroMinutes;
    if (rest.shortBreakMinutes !== undefined) patch.short_break_minutes = rest.shortBreakMinutes;
    if (rest.longBreakMinutes !== undefined) patch.long_break_minutes = rest.longBreakMinutes;
    if (rest.autoStartNext !== undefined) patch.auto_start_next = rest.autoStartNext;

    if (Object.keys(patch).length > 0) {
      const { error } = await this.db.from("settings").update(patch).eq("user_id", userId);
      if (error) throw error;
    }
    if (timeZone !== undefined) {
      const { error } = await this.db.from("users").update({ time_zone: timeZone }).eq("id", userId);
      if (error) throw error;
    }
    return this.getSettings(userId);
  }
}
