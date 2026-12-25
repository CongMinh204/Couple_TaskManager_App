import { supabaseAdmin } from "@/server/persistence/supabase-admin";

/**
 * GET /api/health: 200 while the website reaches its database, 503 when it does not. The uptime check of Sentry asks
 * every few minutes (README, E3). It tells nothing else.
 */
export async function GET() {
  const { error } = await supabaseAdmin().from("users").select("id").limit(1).abortSignal(AbortSignal.timeout(8000));
  return new Response(error ? "database" : "ok", {
    status: error ? 503 : 200,
    headers: { "cache-control": "no-store" },
  });
}
