import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Settings, SettingsDto } from "@/server/dtos/session";
import type { UpdateSettingsRequest } from "@/shared/settings-schema";
import { NotFoundError } from "@/shared/errors/app-errors";

/** The column of each setting. */
const COLUMN: Record<keyof Settings, string> = {
  palette: "palette",
  snowfall: "snowfall",
  fireworks: "fireworks",
  language: "language",
  weekStart: "week_start",
  defaultLeadMinutes: "default_lead_minutes",
  allDayReminderTime: "all_day_reminder_time",
  pomodoroMinutes: "pomodoro_minutes",
  shortBreakMinutes: "short_break_minutes",
  longBreakMinutes: "long_break_minutes",
  autoStartNext: "auto_start_next",
  shareTimer: "share_timer",
  focusMusic: "focus_music",
  skippedSongs: "skipped_songs",
  endBell: "end_bell",
  partnerNickname: "partner_nickname",
};
const SELECT = Object.entries(COLUMN).map(([name, column]) => `${name}:${column}`).join(", ");

/** Personal settings (SDD 4.2.15). RLS limits every query to the caller's row. */
export class SettingsService {
  constructor(private readonly db: SupabaseClient) {}

  async getSettings(userId: string): Promise<SettingsDto> {
    const [settings, user, devices] = await Promise.all([
      this.db.from("settings").select(SELECT).eq("user_id", userId).maybeSingle<Settings>(),
      this.db.from("users").select("time_zone").eq("id", userId).maybeSingle<{ time_zone: string }>(),
      this.db.from("push_subscriptions").select("id").limit(1),
    ]);
    if (settings.error) throw settings.error;
    if (user.error) throw user.error;
    if (devices.error) throw devices.error;
    if (!settings.data || !user.data) throw new NotFoundError();
    const allDayReminderTime = settings.data.allDayReminderTime.slice(0, 5); // without the seconds
    return {
      settings: { ...settings.data, allDayReminderTime },
      timeZone: user.data.time_zone,
      isReminded: devices.data.length > 0,
    };
  }

  /** Saves the given values. The next reminders go by a new time zone or hour by themselves (BR-08, BR-21). */
  async updateSettings(userId: string, request: UpdateSettingsRequest): Promise<SettingsDto> {
    const { timeZone, ...rest } = request;
    const patch = Object.fromEntries(
      Object.entries(rest)
        .filter(([, value]) => value !== undefined)
        .map(([name, value]) => [COLUMN[name as keyof Settings], value]),
    );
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
