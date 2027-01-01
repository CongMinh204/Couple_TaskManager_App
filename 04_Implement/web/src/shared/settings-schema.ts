import { z } from "zod";
import { PALETTES } from "@/constants/palettes";
import { SONG_IDS } from "@/constants/songs";
import { LANGUAGE_KEYS } from "@/i18n/languages";
import { isValidTimeZone } from "@/shared/time-zone";

/** Choices for "Nhắc trước" (OI-02, decided 20/12/2026). null = no reminder. */
export const LEAD_MINUTES = [0, 5, 15, 30, 60, 1440] as const;

/** A time of the day, "09:00". */
export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Length of a timer session (BR-25, MSG19). */
export const sessionMinutes = z.number().int().min(1, "MSG19").max(180, "MSG19");

/** Sounds for the end of a focus session and of a break (UC-22). */
export const END_BELLS = ["single", "two_notes", "wind_chime", "off"] as const;
export type EndBell = (typeof END_BELLS)[number];

export const NICKNAME_MAX = 20;

/** PATCH /api/settings body: every field optional, only given fields change. */
export const updateSettingsSchema = z
  .object({
    palette: z.enum(Object.keys(PALETTES) as [keyof typeof PALETTES, ...(keyof typeof PALETTES)[]]),
    snowfall: z.boolean(),
    fireworks: z.boolean(),
    language: z.enum(LANGUAGE_KEYS),
    weekStart: z.number().int().min(1).max(7),
    defaultLeadMinutes: z.union([z.literal(LEAD_MINUTES), z.null()]),
    allDayReminderTime: z.string().regex(HHMM, "HH:MM"),
    pomodoroMinutes: sessionMinutes,
    shortBreakMinutes: sessionMinutes,
    longBreakMinutes: sessionMinutes,
    autoStartNext: z.boolean(),
    shareTimer: z.boolean(),
    focusMusic: z.boolean(),
    skippedSongs: z.array(z.enum(SONG_IDS)),
    endBell: z.enum(END_BELLS),
    /** Empty: the partner goes by their own name again. */
    partnerNickname: z
      .string()
      .trim()
      .max(NICKNAME_MAX)
      .transform((name) => name || null)
      .nullable(),
    timeZone: z.string().refine(isValidTimeZone, "invalid time zone"),
  })
  .partial()
  .strict();

export type UpdateSettingsRequest = z.infer<typeof updateSettingsSchema>;
