import { after } from "next/server";
import { z } from "zod";
import { requestContext } from "@/server/http/context";
import { handle } from "@/server/http/handle";
import { reportProblem } from "@/server/http/report-problem";
import { supabaseAdmin } from "@/server/persistence/supabase-admin";
import { PartnerNoticeService } from "@/server/services/partner-notice-service";
import { TimerService } from "@/server/services/timer-service";
import { togetherActionSchema, togetherSchema } from "@/shared/timer-schema";

const paramsSchema = z.object({ action: togetherActionSchema });

/** POST /api/timer/together/ask|first|cancel|join|decline|leave|next (README, J1 to J9). Returns TimerStateDto. */
export async function POST(request: Request, ctx: RouteContext<"/api/timer/together/[action]">) {
  return handle(async () => {
    const { action } = paramsSchema.parse(await ctx.params);
    const body = togetherSchema.parse(await request.json().catch(() => null));
    const { db, user } = await requestContext();
    const { state, notice } = await new TimerService(db).together(user.id, action, body);
    // Who pressed waits for nothing of this, and an open app of the partner finds it out by itself.
    if (notice) {
      after(async () => {
        try {
          await new PartnerNoticeService(supabaseAdmin()).send(user.id, notice);
        } catch (error) {
          console.error(error);
          await reportProblem(error);
        }
      });
    }
    return state;
  });
}
