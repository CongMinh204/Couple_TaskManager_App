import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { TimerService } from "@/server/services/timer-service";
import { focusHistoryQuerySchema, startTimerSchema } from "@/shared/timer-schema";

/** GET /api/timer/sessions?period&date&ownerId (UC-24). Returns FocusHistoryDto. */
export async function GET(request: Request) {
  return handle(async () => {
    const query = focusHistoryQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { db, user } = await requestContext();
    return new TimerService(db).getHistory(user.id, query);
  });
}

/** POST /api/timer/sessions (UC-21). Returns TimerStateDto. */
export async function POST(request: Request) {
  return handle(async () => {
    const body = startTimerSchema.parse(await request.json().catch(() => null));
    const { db, user } = await requestContext();
    return new TimerService(db).start(user.id, body);
  }, 201);
}
