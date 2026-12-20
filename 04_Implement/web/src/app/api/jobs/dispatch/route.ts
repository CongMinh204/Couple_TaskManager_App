import { NextResponse } from "next/server";
import { isAuthorizedJob } from "@/server/jobs/authorize-job";
import { runSpikeDispatch } from "@/server/jobs/spike-dispatch";

/**
 * Called every minute by pg_cron through pg_net (SDD 1.1, BR-23).
 * Phase 0: records a heartbeat (spikes S2, S3) and sends due test pushes (S1).
 * Phase 1 (M6) replaces the body with ReminderDispatchService.
 */
export async function POST(request: Request) {
  if (!isAuthorizedJob(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const result = await runSpikeDispatch();
  return NextResponse.json(result);
}
