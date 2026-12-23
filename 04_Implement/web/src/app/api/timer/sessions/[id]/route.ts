import { z } from "zod";
import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { TimerService } from "@/server/services/timer-service";

/** DELETE /api/timer/sessions/{id} (UC-25). */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/timer/sessions/[id]">) {
  return handle(async () => {
    const id = z.uuid().parse((await ctx.params).id);
    const { db } = await requestContext();
    await new TimerService(db).deleteSession(id);
    return null;
  });
}
