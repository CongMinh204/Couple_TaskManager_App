import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Language } from "@/i18n/languages";
import type { PartnerDto, SessionUserDto } from "@/server/dtos/session";
import { UnauthorizedError } from "@/shared/errors/app-errors";
import { maskEmail } from "@/shared/invite-code";
import { FALLBACK_TIME_ZONE, isValidTimeZone } from "@/shared/time-zone";
import { avatarUrl } from "./avatar-service";

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  time_zone: string;
  partner_id: string | null;
}

const USER_COLUMNS = "id, email, display_name, time_zone, partner_id";

/** Profile of the signed-in user (SDD 4.2.2). Uses the caller's client, so RLS applies. */
export class ProfileService {
  constructor(private readonly db: SupabaseClient) {}

  /**
   * Creates the user row and default settings on the first sign-in (BR-02),
   * with the browser's time zone and language. Safe to call again: existing rows are kept. Returns the language of the
   * account.
   */
  async bootstrapProfile(user: User, browserTimeZone: string | null, language: Language): Promise<Language> {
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

    const settings = await this.db.from("settings").select("language").eq("user_id", user.id).maybeSingle<{ language: Language }>();
    if (settings.error) throw settings.error;
    if (settings.data) return settings.data.language;
    const created = await this.db.from("settings").insert({ user_id: user.id, language });
    if (created.error && created.error.code !== "23505") throw created.error;
    return language;
  }

  /** SessionUserDto of the caller and the partner (SDD 4.1.1 getSession). */
  async getSessionUser(userId: string): Promise<SessionUserDto> {
    // RLS: the caller's rows and the partner's; the settings are the caller's only.
    const [users, avatars, settings] = await Promise.all([
      this.db.from("users").select(USER_COLUMNS).returns<UserRow[]>(),
      this.db.from("avatars").select("user_id, updated_at").returns<{ user_id: string; updated_at: string }[]>(),
      this.db.from("settings").select("partner_nickname").eq("user_id", userId).maybeSingle<{ partner_nickname: string | null }>(),
    ]);
    if (users.error) throw users.error;
    if (avatars.error) throw avatars.error;
    if (settings.error) throw settings.error;
    const me = users.data.find((u) => u.id === userId);
    if (!me) throw new UnauthorizedError();
    const pictureOf = (id: string) => {
      const row = avatars.data.find((a) => a.user_id === id);
      return row ? avatarUrl(id, row.updated_at) : null;
    };
    const other = me.partner_id && users.data.find((u) => u.id === me.partner_id);
    const partner: PartnerDto | null = other
      ? {
          id: other.id,
          displayName: settings.data?.partner_nickname ?? other.display_name,
          ownName: other.display_name,
          avatarUrl: pictureOf(other.id),
          timeZone: other.time_zone,
          maskedEmail: maskEmail(other.email),
        }
      : null;
    return {
      id: me.id,
      email: me.email,
      displayName: me.display_name,
      avatarUrl: pictureOf(me.id),
      timeZone: me.time_zone,
      partner,
    };
  }
}
