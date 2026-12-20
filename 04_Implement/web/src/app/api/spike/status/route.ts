import { NextResponse } from "next/server";
import { isSpikeAllowed } from "@/server/jobs/spike-access";
import { supabaseAdmin } from "@/server/persistence/supabase-admin";
import { summarizeHeartbeats } from "@/lib/heartbeats";

/** Heartbeat report for spikes S2 (every minute, 24 h) and S3 (does the project pause?). */
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  if (!isSpikeAllowed(code)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const since = new Date(Date.now() - 7 * 24 * 60 * 60_000).toISOString();
  const { data, error } = await supabaseAdmin()
    .from("spike_heartbeats")
    .select("at")
    .gte("at", since)
    .order("at", { ascending: true })
    .limit(20_000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(summarizeHeartbeats(data.map((r) => new Date(r.at as string)), new Date()));
}
