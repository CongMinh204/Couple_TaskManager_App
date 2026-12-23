import { z } from "zod";
import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { HabitService } from "@/server/services/habit-service";
import { habitDetailQuerySchema, habitSchema } from "@/shared/habit-schema";

/** GET /api/habits/{id}?month=yyyy-MM (UC-29). Returns HabitDetailDto. */
export async function GET(request: Request, ctx: RouteContext<"/api/habits/[id]">) {
  return handle(async () => {
    const id = z.uuid().parse((await ctx.params).id);
    const { month } = habitDetailQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { db, user } = await requestContext();
    return new HabitService(db).getDetail(user.id, id, month);
  });
}

/** PATCH /api/habits/{id} (UC-27). Returns HabitDto. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/habits/[id]">) {
  return handle(async () => {
    const id = z.uuid().parse((await ctx.params).id);
    const body = habitSchema.parse(await request.json().catch(() => null));
    const { db } = await requestContext();
    return new HabitService(db).updateHabit(id, body);
  });
}

/** DELETE /api/habits/{id} (UC-32). */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/habits/[id]">) {
  return handle(async () => {
    const id = z.uuid().parse((await ctx.params).id);
    const { db } = await requestContext();
    await new HabitService(db).deleteHabit(id);
    return null;
  });
}
