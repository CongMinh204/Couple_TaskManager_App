import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { TimerService } from "@/server/services/timer-service";

/** GET /api/timer/active (UC-21): the caller's running session and recent ones. Returns TimerStateDto. */
export async function GET() {
  return handle(async () => {
    const { db, user } = await requestContext();
    return new TimerService(db).getState(user.id);
  });
}
