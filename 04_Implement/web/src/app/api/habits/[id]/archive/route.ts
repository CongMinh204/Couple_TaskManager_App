import { z } from "zod";
import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { HabitService } from "@/server/services/habit-service";
import { archiveHabitSchema } from "@/shared/habit-schema";

/** PATCH /api/habits/{id}/archive (UC-31). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/habits/[id]/archive">) {
  return handle(async () => {
    const id = z.uuid().parse((await ctx.params).id);
    const { archived } = archiveHabitSchema.parse(await request.json().catch(() => null));
    const { db } = await requestContext();
    await new HabitService(db).setArchived(id, archived);
    return null;
  });
}
