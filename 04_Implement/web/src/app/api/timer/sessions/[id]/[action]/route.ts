import { z } from "zod";
import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { TimerService } from "@/server/services/timer-service";
import { timerActionSchema } from "@/shared/timer-schema";

const paramsSchema = z.object({ id: z.uuid(), action: timerActionSchema });

/** POST /api/timer/sessions/{id}/pause|resume|stop|complete (UC-21, UC-22). Returns TimerStateDto. */
export async function POST(_request: Request, ctx: RouteContext<"/api/timer/sessions/[id]/[action]">) {
  return handle(async () => {
    const { id, action } = paramsSchema.parse(await ctx.params);
    const { db, user } = await requestContext();
    return new TimerService(db).change(user.id, id, action);
  });
}
