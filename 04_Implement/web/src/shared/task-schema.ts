import { z } from "zod";
import { LEAD_MINUTES } from "@/shared/settings-schema";

/** Length limits (D3, decided 20/12/2026). */
export const TASK_LIMITS = { title: 200, notes: 2000, subtask: 200, subtasks: 50 } as const;

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "MSG03");
const isoDate = z.iso.date();

export const recurrenceSchema = z
  .object({
    type: z.enum(["daily", "weekly", "monthly"]),
    endDate: isoDate.nullable().default(null),
    count: z.number().int().min(1).max(999).nullable().default(null),
  })
  .refine((r) => r.endDate === null || r.count === null, { message: "MSG02", path: ["count"] });

const fields = {
  title: z.string().trim().min(1, "MSG02").max(TASK_LIMITS.title),
  notes: z.string().max(TASK_LIMITS.notes).nullable(),
  dueDate: isoDate,
  isAllDay: z.boolean(),
  startTime: hhmm.nullable(),
  endTime: hhmm.nullable(),
  leadMinutes: z.union([z.literal(LEAD_MINUTES), z.null()]),
  recurrence: recurrenceSchema.nullable(),
  priority: z.enum(["high", "medium", "low"]),
  labelId: z.uuid().nullable(),
  isPrivate: z.boolean(),
};

type TimeFields = {
  isAllDay?: boolean;
  startTime?: string | null;
  endTime?: string | null;
  dueDate?: string;
  recurrence?: { endDate: string | null } | null;
};

/** BR-12: a timed task needs a start and an end after it; a series cannot end before it starts. */
function checkTimes(v: TimeFields, ctx: z.RefinementCtx) {
  if (v.isAllDay === false) {
    if (!v.startTime) ctx.addIssue({ code: "custom", message: "MSG03", path: ["startTime"] });
    if (!v.endTime) ctx.addIssue({ code: "custom", message: "MSG03", path: ["endTime"] });
    if (v.startTime && v.endTime && v.endTime <= v.startTime)
      ctx.addIssue({ code: "custom", message: "MSG03", path: ["endTime"] });
  }
  if (v.dueDate && v.recurrence?.endDate && v.recurrence.endDate < v.dueDate)
    ctx.addIssue({ code: "custom", message: "MSG02", path: ["recurrence", "endDate"] });
}

/** POST /api/tasks (SDD 4.3.4). */
export const createTaskSchema = z
  .object({
    ...fields,
    subtasks: z.array(z.string().trim().min(1).max(TASK_LIMITS.subtask)).max(TASK_LIMITS.subtasks),
  })
  .strict()
  .superRefine(checkTimes);

export const subtaskInputSchema = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(1).max(TASK_LIMITS.subtask),
  isDone: z.boolean(),
});

/** PATCH /api/tasks/{id} (SDD 4.3.5). Only the given fields change. */
export const updateTaskSchema = z
  .object({
    fields: z.object(fields).partial().strict().superRefine(checkTimes),
    scope: z.enum(["this", "series"]).default("this"),
    subtasks: z.array(subtaskInputSchema).max(TASK_LIMITS.subtasks).optional(),
  })
  .strict();

export const toggleSubtaskSchema = z.object({ isDone: z.boolean() }).strict();
export const deleteScopeSchema = z.enum(["this", "series"]).default("this");

export type CreateTaskRequest = z.infer<typeof createTaskSchema>;
export type UpdateTaskRequest = z.input<typeof updateTaskSchema>;
export type SubtaskInput = z.infer<typeof subtaskInputSchema>;
