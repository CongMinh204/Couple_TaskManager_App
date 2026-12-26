import { handle } from "@/server/http/handle";
import { languageOfRequest } from "@/server/http/language";
import { supabaseForRequest } from "@/server/persistence/supabase-server";
import { AuthService } from "@/server/services/auth-service";
import { ProfileService } from "@/server/services/profile-service";

/** GET /api/auth/session. Returns SessionUserDto of the caller and the partner. */
export async function GET() {
  return handle(async () => {
    const db = await supabaseForRequest();
    const user = await new AuthService(db).getCurrentUser();
    const profiles = new ProfileService(db);
    try {
      return await profiles.getSessionUser(user.id);
    } catch {
      // The callback failed after the session was created: finish the profile now.
      await profiles.bootstrapProfile(user, null, await languageOfRequest());
      return profiles.getSessionUser(user.id);
    }
  });
}
