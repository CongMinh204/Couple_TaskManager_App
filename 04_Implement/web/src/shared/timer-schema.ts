import { z } from "zod";
import { sessionMinutes } from "@/shared/settings-schema";

/** POST /api/timer/sessions (SDD 4.3.21). */
export const startTimerSchema = z
  .object({
    type: z.enum(["focus", "short_break", "long_break", "custom"]),
    minutes: sessionMinutes,
    taskId: z.uuid().nullable().default(null),
  })
  .strict();

/** Last part of POST /api/timer/sessions/{id}/{action}. */
export const timerActionSchema = z.enum(["pause", "resume", "stop", "complete"]);

/** Last part of POST /api/timer/together/{action}. */
export const togetherActionSchema = z.enum(["ask", "first", "cancel", "join", "decline", "leave", "next"]);

/** POST /api/timer/together/{action}: what the user wants to do in it, and with `ask` how long. */
export const togetherSchema = z
  .object({
    type: z.enum(["focus", "custom"]).optional(),
    minutes: sessionMinutes.optional(),
    taskId: z.uuid().nullable().default(null),
  })
  .strict()
  .refine(({ type, minutes }) => !type === !minutes);

/** GET /api/timer/together: what the app knows already. */
export const timerLookSchema = z.object({ stamp: z.string().max(40).optional() });

/** PATCH /api/timer/sessions/{id}: the task a saved session belongs to, or none. */
export const moveSessionSchema = z.object({ taskId: z.uuid().nullable() }).strict();

/** GET /api/timer/sessions (SDD 4.3.23). Without a date: the latest day, week or month with a focus session. */
export const focusHistoryQuerySchema = z.object({
  ownerId: z.uuid().optional(),
  period: z.enum(["day", "week", "month"]),
  date: z.iso.date().optional(),
});

export type StartTimerRequest = z.infer<typeof startTimerSchema>;
export type TogetherRequest = z.input<typeof togetherSchema>;
export type FocusHistoryQuery = z.infer<typeof focusHistoryQuerySchema>;
