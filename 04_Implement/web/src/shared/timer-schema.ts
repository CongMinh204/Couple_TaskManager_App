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

/** GET /api/timer/sessions (SDD 4.3.23). */
export const focusHistoryQuerySchema = z.object({
  ownerId: z.uuid().optional(),
  period: z.enum(["day", "week", "month"]),
  date: z.iso.date(),
});

export type StartTimerRequest = z.infer<typeof startTimerSchema>;
export type FocusHistoryQuery = z.infer<typeof focusHistoryQuerySchema>;
