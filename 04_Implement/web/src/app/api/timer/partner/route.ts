import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { TimerService } from "@/server/services/timer-service";

/** GET /api/timer/partner: the partner's running focus session, when they share it. Returns PartnerTimerDto. */
export async function GET() {
  return handle(async () => {
    const { db } = await requestContext();
    return new TimerService(db).getPartnerState();
  });
}
