import { z } from "zod";
import { LABEL_COLORS, type LabelColor } from "@/shared/label-schema";
import { HHMM } from "@/shared/settings-schema";

/** In the order of the form (SC-10). The database accepts these only. */
export const HABIT_ICONS = [
  "droplet", "book", "moon", "sparkle", "flame", "cup", "sun", "timer", "history", "habits", "check", "calendar",
  "reading", "code",
] as const;
export type HabitIcon = (typeof HABIT_ICONS)[number];

/** A habit has the colours of the labels. */
export const HABIT_COLORS = LABEL_COLORS;
export type HabitColor = LabelColor;

/** Name and unit: D3, decided 20/12/2026. */
export const HABIT_LIMITS = { name: 60, unit: 20, target: 999 } as const;

/** POST /api/habits and PATCH /api/habits/{id} (SDD 4.3.26). */
export const habitSchema = z
  .object({
    name: z.string().trim().min(1, "MSG02").max(HABIT_LIMITS.name),
    icon: z.enum(HABIT_ICONS),
    color: z.enum(HABIT_COLORS),
    weekdays: z.array(z.number().int().min(1).max(7)).min(1).transform((days) => [...new Set(days)].sort()),
    dailyTarget: z.number().int().min(1).max(HABIT_LIMITS.target),
    unit: z.string().trim().min(1).max(HABIT_LIMITS.unit).nullable(),
    reminderTime: z.string().regex(HHMM).nullable(),
    startDate: z.iso.date(),
  })
  .strict();

/** POST /api/habits/{id}/check-ins (SDD 4.3.27): a negative delta takes checks back. */
export const checkInSchema = z
  .object({
    date: z.iso.date(),
    delta: z.number().int().min(-HABIT_LIMITS.target).max(HABIT_LIMITS.target),
  })
  .strict();

export const archiveHabitSchema = z.object({ archived: z.boolean() }).strict();

export const habitListQuerySchema = z.object({ ownerId: z.uuid().optional() });
export const habitDetailQuerySchema = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional() });

export type HabitRequest = z.infer<typeof habitSchema>;
export type CheckInRequest = z.infer<typeof checkInSchema>;
