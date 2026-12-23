import { z } from "zod";
import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { HabitService } from "@/server/services/habit-service";
import { checkInSchema } from "@/shared/habit-schema";

/** POST /api/habits/{id}/check-ins (UC-28, UC-30). Returns HabitDto. */
export async function POST(request: Request, ctx: RouteContext<"/api/habits/[id]/check-ins">) {
  return handle(async () => {
    const id = z.uuid().parse((await ctx.params).id);
    const body = checkInSchema.parse(await request.json().catch(() => null));
    const { db } = await requestContext();
    return new HabitService(db).checkIn(id, body);
  });
}
