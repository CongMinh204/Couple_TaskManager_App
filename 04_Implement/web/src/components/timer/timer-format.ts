import type { SessionType } from "@/server/dtos/timer";
import type { SettingsDto } from "@/server/dtos/session";

export type TimerSettings = SettingsDto["settings"];

/** Lengths from Settings (BR-25); a custom session has its own. */
export function usualMinutes(settings: TimerSettings): Record<Exclude<SessionType, "custom">, number> {
  return {
    focus: settings.pomodoroMinutes,
    short_break: settings.shortBreakMinutes,
    long_break: settings.longBreakMinutes,
  };
}
