import { z } from "zod";
import { handle } from "@/server/http/handle";
import { requestContext } from "@/server/http/context";
import { TaskService } from "@/server/services/task-service";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** A month or a week plus padding is at most 42 days; anything larger is not a calendar request. */
const MAX_DAYS = 45;

const querySchema = z
  .object({ from: day, to: day, ownerId: z.uuid().optional() })
  .refine((q) => q.from <= q.to, { path: ["to"], message: "MSG02" })
  .refine((q) => (Date.parse(q.to) - Date.parse(q.from)) / 86_400_000 < MAX_DAYS, { path: ["to"], message: "MSG02" });

/** GET /api/calendar?from&to&ownerId (UC-15, UC-16). Returns CalendarDto. */
export async function GET(request: Request) {
  return handle(async () => {
    const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { db, user } = await requestContext();
    return new TaskService(db).getCalendar(user.id, query);
  });
}
