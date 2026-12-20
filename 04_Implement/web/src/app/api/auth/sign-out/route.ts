import { handle } from "@/server/http/handle";
import { supabaseForRequest } from "@/server/persistence/supabase-server";
import { AuthService } from "@/server/services/auth-service";

/** POST /api/auth/sign-out (UC-02). Ends the session on this device. */
export async function POST() {
  return handle(async () => {
    await new AuthService(await supabaseForRequest()).signOut();
    return null;
  });
}
