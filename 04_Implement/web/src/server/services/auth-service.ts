import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { UnauthorizedError } from "@/shared/errors/app-errors";

/** Session handling on top of Supabase Auth (SDD 4.2.1). */
export class AuthService {
  constructor(private readonly db: SupabaseClient) {}

  /** Exchanges the OAuth code for a session stored in httpOnly cookies. */
  async exchangeCode(code: string): Promise<User> {
    const { data, error } = await this.db.auth.exchangeCodeForSession(code);
    if (error || !data.user) throw new UnauthorizedError(error);
    return data.user;
  }

  /** The verified user of the request, or UnauthorizedError. */
  async getCurrentUser(): Promise<User> {
    const { data, error } = await this.db.auth.getUser();
    if (error || !data.user) throw new UnauthorizedError();
    return data.user;
  }

  async signOut(): Promise<void> {
    await this.db.auth.signOut({ scope: "local" });
  }
}
