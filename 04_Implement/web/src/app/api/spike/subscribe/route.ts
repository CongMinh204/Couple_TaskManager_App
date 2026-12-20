import { NextResponse } from "next/server";
import { z } from "zod";
import { isSpikeAllowed } from "@/server/jobs/spike-access";
import { supabaseAdmin } from "@/server/persistence/supabase-admin";

const body = z.object({
  code: z.string(),
  label: z.string().trim().min(1).max(40),
  subscription: z.object({
    endpoint: z.url(),
    keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
  }),
});

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  if (!isSpikeAllowed(parsed.data.code)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const { subscription, label } = parsed.data;
  const { data, error } = await supabaseAdmin()
    .from("spike_push_subscriptions")
    .upsert(
      {
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        label,
        user_agent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
      },
      { onConflict: "endpoint" },
    )
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id: data.id });
}
