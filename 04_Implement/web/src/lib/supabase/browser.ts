import { createBrowserClient } from "@supabase/ssr";
import { assertPublicEnv } from "@/shared/config/public-env";

/** Browser client, used only to start the Google OAuth flow (data goes through /api). */
export function supabaseBrowser() {
  const { supabaseUrl, supabaseAnonKey } = assertPublicEnv();
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
