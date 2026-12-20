import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { supabaseForRequest } from "@/server/persistence/supabase-server";
import { AuthService } from "@/server/services/auth-service";

/** The caller's RLS-bound client and verified user; UnauthorizedError when signed out. */
export async function requestContext(): Promise<{ db: SupabaseClient; user: User }> {
  const db = await supabaseForRequest();
  const user = await new AuthService(db).getCurrentUser();
  return { db, user };
}
