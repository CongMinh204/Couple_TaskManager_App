import { z } from "zod";
import { PALETTES } from "@/constants/palettes";
import { isValidTimeZone } from "@/shared/time-zone";

/** Choices for "Nhắc trước" (OI-02, decided 20/12/2026). null = no reminder. */
export const LEAD_MINUTES = [0, 5, 15, 30, 60, 1440] as const;

/** A time of the day, "09:00". */
export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Length of a timer session (BR-25, MSG19). */
export const sessionMinutes = z.number().int().min(1, "MSG19").max(180, "MSG19");

/** PATCH /api/settings body: every field optional, only given fields change. */
export const updateSettingsSchema = z
  .object({
    palette: z.enum(Object.keys(PALETTES) as [keyof typeof PALETTES, ...(keyof typeof PALETTES)[]]),
    weekStart: z.number().int().min(1).max(7),
    defaultLeadMinutes: z.union([z.literal(LEAD_MINUTES), z.null()]),
    allDayReminderTime: z.string().regex(HHMM, "HH:MM"),
    pomodoroMinutes: sessionMinutes,
    shortBreakMinutes: sessionMinutes,
    longBreakMinutes: sessionMinutes,
    autoStartNext: z.boolean(),
    timeZone: z.string().refine(isValidTimeZone, "invalid time zone"),
  })
  .partial()
  .strict();

export type UpdateSettingsRequest = z.infer<typeof updateSettingsSchema>;
