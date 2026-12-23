import type { SessionType } from "@/server/dtos/timer";
import type { SettingsDto } from "@/server/dtos/session";

export const TYPE_LABELS: Record<SessionType, string> = {
  focus: "Pomodoro",
  short_break: "Nghỉ ngắn",
  long_break: "Nghỉ dài",
  custom: "Tùy chỉnh",
};

export type TimerSettings = SettingsDto["settings"];

/** Lengths from Settings (BR-25); a custom session has its own. */
export function usualMinutes(settings: TimerSettings): Record<Exclude<SessionType, "custom">, number> {
  return {
    focus: settings.pomodoroMinutes,
    short_break: settings.shortBreakMinutes,
    long_break: settings.longBreakMinutes,
  };
}
