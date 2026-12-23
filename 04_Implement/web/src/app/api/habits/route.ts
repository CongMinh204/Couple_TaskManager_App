import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { HabitService } from "@/server/services/habit-service";
import { habitListQuerySchema, habitSchema } from "@/shared/habit-schema";

/** GET /api/habits?ownerId (UC-26). Returns HabitListDto. */
export async function GET(request: Request) {
  return handle(async () => {
    const { ownerId } = habitListQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { db, user } = await requestContext();
    return new HabitService(db).listHabits(user.id, ownerId);
  });
}

/** POST /api/habits (UC-27). Returns HabitDto. */
export async function POST(request: Request) {
  return handle(async () => {
    const body = habitSchema.parse(await request.json().catch(() => null));
    const { db } = await requestContext();
    return new HabitService(db).createHabit(body);
  }, 201);
}
