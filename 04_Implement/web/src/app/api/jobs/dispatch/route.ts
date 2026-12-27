import { handle } from "@/server/http/handle";
import { isAuthorizedJob } from "@/server/jobs/authorize-job";
import { supabaseAdmin } from "@/server/persistence/supabase-admin";
import { ReminderService } from "@/server/services/reminder-service";
import { UnauthorizedError } from "@/shared/errors/app-errors";

/** POST /api/jobs/dispatch: sends what is due (SDD 3.5.2). The database looks every ten seconds and calls only then. */
export async function POST(request: Request) {
  return handle(async () => {
    if (!isAuthorizedJob(request)) throw new UnauthorizedError();
    return new ReminderService(supabaseAdmin()).sendDue();
  });
}
