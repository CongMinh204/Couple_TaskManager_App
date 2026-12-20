import { handle } from "@/server/http/handle";
import { supabaseForRequest } from "@/server/persistence/supabase-server";
import { AuthService } from "@/server/services/auth-service";
import { SettingsService } from "@/server/services/settings-service";
import { updateSettingsSchema } from "@/shared/settings-schema";

/** GET /api/settings (SDD 4.1.10). Returns SettingsDto. */
export async function GET() {
  return handle(async () => {
    const db = await supabaseForRequest();
    const user = await new AuthService(db).getCurrentUser();
    return new SettingsService(db).getSettings(user.id);
  });
}

/** PATCH /api/settings (UC-35). Saves the given values and returns SettingsDto. */
export async function PATCH(request: Request) {
  return handle(async () => {
    const body = updateSettingsSchema.parse(await request.json().catch(() => ({})));
    const db = await supabaseForRequest();
    const user = await new AuthService(db).getCurrentUser();
    return new SettingsService(db).updateSettings(user.id, body);
  });
}
