import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverEnv } from "@/shared/config/server-env";

let admin: SupabaseClient | undefined;

/**
 * Service-role client (SDD 1.2.2, server/persistence). Bypasses RLS, so it is
 * used only by the scheduled job and by server code that checks access itself.
 */
export function supabaseAdmin(): SupabaseClient {
  if (!admin) {
    const env = serverEnv();
    admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return admin;
}
