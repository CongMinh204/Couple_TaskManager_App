import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { TimerService } from "@/server/services/timer-service";
import { timerLookSchema } from "@/shared/timer-schema";

/** GET /api/timer/together?stamp: what the partner has done since in the session of both. Returns TimerLookDto. */
export async function GET(request: Request) {
  const answer = await handle(async () => {
    const { stamp } = timerLookSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { db, user } = await requestContext();
    return new TimerService(db).look(user.id, stamp ?? null);
  });
  // It goes past the proxy and may carry a refreshed session, which no cache on the way may keep.
  answer.headers.set("cache-control", "private, no-store");
  return answer;
}
