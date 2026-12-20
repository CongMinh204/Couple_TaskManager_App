import { NextResponse } from "next/server";
import { z } from "zod";
import { isSpikeAllowed } from "@/server/jobs/spike-access";
import { supabaseAdmin } from "@/server/persistence/supabase-admin";

const body = z.object({
  code: z.string(),
  subscriptionId: z.number().int().positive(),
  delayMinutes: z.number().int().min(1).max(60),
});

/** Queues one test push; the every-minute job sends it (spike S1 + S2 together). */
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  if (!isSpikeAllowed(parsed.data.code)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const dueAt = new Date(Date.now() + parsed.data.delayMinutes * 60_000);
  const { error } = await supabaseAdmin()
    .from("spike_scheduled_pushes")
    .insert({ subscription_id: parsed.data.subscriptionId, due_at: dueAt.toISOString() });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ dueAt: dueAt.toISOString() });
}
