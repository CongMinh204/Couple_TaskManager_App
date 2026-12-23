import { z } from "zod";
import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { TimerService } from "@/server/services/timer-service";
import { moveSessionSchema } from "@/shared/timer-schema";

/** PATCH /api/timer/sessions/{id} (UC-25). Gives a saved session another task. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/timer/sessions/[id]">) {
  return handle(async () => {
    const id = z.uuid().parse((await ctx.params).id);
    const { taskId } = moveSessionSchema.parse(await request.json().catch(() => null));
    const { db } = await requestContext();
    await new TimerService(db).moveSession(id, taskId);
    return null;
  });
}

/** DELETE /api/timer/sessions/{id} (UC-25). */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/timer/sessions/[id]">) {
  return handle(async () => {
    const id = z.uuid().parse((await ctx.params).id);
    const { db } = await requestContext();
    await new TimerService(db).deleteSession(id);
    return null;
  });
}
