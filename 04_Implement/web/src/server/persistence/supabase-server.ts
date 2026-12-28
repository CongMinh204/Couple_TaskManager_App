import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { assertPublicEnv } from "@/shared/config/public-env";
import { SESSION_COOKIE } from "./session-cookie";

/**
 * Supabase client bound to the caller's session cookie, so RLS applies
 * (SDD 1.2.2, SupabaseDb user client). Create one per request.
 */
export async function supabaseForRequest(): Promise<SupabaseClient> {
  const { supabaseUrl, supabaseAnonKey } = assertPublicEnv();
  const cookieStore = await cookies();
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: SESSION_COOKIE,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}
