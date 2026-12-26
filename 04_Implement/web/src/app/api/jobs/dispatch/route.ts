import { NextResponse } from "next/server";
import { isAuthorizedJob } from "@/server/jobs/authorize-job";

/**
 * Called every minute by pg_cron through pg_net (SDD 1.1, BR-23).
 * Nothing to send yet: ReminderDispatchService comes here with the reminders (M6).
 */
export async function POST(request: Request) {
  if (!isAuthorizedJob(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
