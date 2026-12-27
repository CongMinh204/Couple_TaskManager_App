import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExportDataDto } from "@/server/dtos/export";
import { HabitService } from "./habit-service";
import { LabelService } from "./label-service";
import { SettingsService } from "./settings-service";
import { TaskService } from "./task-service";
import { TimerService } from "./timer-service";

/** Everything the caller owns (SDD 4.2.16, UC-37, BR-37). The browser makes the file. */
export class ExportService {
  constructor(private readonly db: SupabaseClient) {}

  async collectUserData(userId: string): Promise<ExportDataDto> {
    const [tasks, labels, timerSessions, { habits, logs }, { settings, timeZone }] = await Promise.all([
      new TaskService(this.db).getAll(userId),
      new LabelService(this.db).getLabels(userId),
      new TimerService(this.db).getAll(userId),
      new HabitService(this.db).getAll(userId),
      new SettingsService(this.db).getSettings(userId),
    ]);
    return {
      exportedAt: new Date().toISOString(),
      tasks,
      labels: labels.map(({ id, name, color }) => ({ id, name, color })),
      timerSessions,
      habits,
      habitLogs: logs,
      settings: { settings, timeZone },
    };
  }
}
