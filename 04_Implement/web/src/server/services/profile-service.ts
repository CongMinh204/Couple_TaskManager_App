import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { SessionUserDto } from "@/server/dtos/session";
import { FALLBACK_TIME_ZONE, isValidTimeZone } from "@/shared/time-zone";
import { UnauthorizedError } from "@/shared/errors/app-errors";

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  time_zone: string;
  partner_id: string | null;
}

const USER_COLUMNS = "id, email, display_name, avatar_url, time_zone, partner_id";

/** Profile of the signed-in user (SDD 4.2.2). Uses the caller's client, so RLS applies. */
export class ProfileService {
  constructor(private readonly db: SupabaseClient) {}

  /**
   * Creates the user row and default settings on the first sign-in (BR-02),
   * with the browser's time zone. Safe to call again: existing rows are kept.
   */
  async bootstrapProfile(user: User, browserTimeZone: string | null): Promise<void> {
    const meta = user.user_metadata ?? {};
    const displayName =
      String(meta.full_name ?? meta.name ?? "").trim().slice(0, 100) || (user.email ?? "bạn").split("@")[0];
    const timeZone = isValidTimeZone(browserTimeZone) ? browserTimeZone : FALLBACK_TIME_ZONE;

    const existing = await this.db.from("users").select("id").eq("id", user.id).maybeSingle();
    if (existing.error) throw existing.error;
    if (!existing.data) {
      const inserted = await this.db.from("users").insert({
        id: user.id,
        email: user.email,
        display_name: displayName,
        avatar_url: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
        time_zone: timeZone,
      });
      // 23505: created by a parallel request; fine.
      if (inserted.error && inserted.error.code !== "23505") throw inserted.error;
    }

    const settings = await this.db.from("settings").select("user_id").eq("user_id", user.id).maybeSingle();
    if (settings.error) throw settings.error;
    if (!settings.data) {
      const created = await this.db.from("settings").insert({ user_id: user.id });
      if (created.error && created.error.code !== "23505") throw created.error;
    }
  }

  /** SessionUserDto of the caller and the partner (SDD 4.1.1 getSession). */
  async getSessionUser(userId: string): Promise<SessionUserDto> {
    const { data, error } = await this.db.from("users").select(USER_COLUMNS).returns<UserRow[]>();
    if (error) throw error;
    const me = data.find((u) => u.id === userId);
    if (!me) throw new UnauthorizedError();
    const partner = me.partner_id ? data.find((u) => u.id === me.partner_id) : undefined;
    return {
      id: me.id,
      email: me.email,
      displayName: me.display_name,
      avatarUrl: me.avatar_url,
      timeZone: me.time_zone,
      partner: partner
        ? { id: partner.id, displayName: partner.display_name, avatarUrl: partner.avatar_url, timeZone: partner.time_zone }
        : null,
    };
  }
}
