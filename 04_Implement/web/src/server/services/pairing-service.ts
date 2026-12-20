import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { InviteCodeDto, PairingDto, PartnerDto } from "@/server/dtos/session";
import { AlreadyPairedError, InvalidCodeError, LockedError, UnauthorizedError } from "@/shared/errors/app-errors";
import { maskEmail } from "@/shared/invite-code";

type RpcStatus = "ok" | "MSG24" | "MSG25" | "MSG26";

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  time_zone: string;
  partner_id: string | null;
}

function throwForStatus(status: RpcStatus): void {
  if (status === "MSG24") throw new InvalidCodeError();
  if (status === "MSG25") throw new AlreadyPairedError();
  if (status === "MSG26") throw new LockedError();
}

/**
 * Invite codes, pairing and unpairing (SDD 4.2.17). Every write goes through
 * the SECURITY DEFINER functions of migration 20261220020000 (BR-39 to BR-41).
 */
export class PairingService {
  constructor(private readonly db: SupabaseClient) {}

  /** The partner, or the active invite code (created when there is none). */
  async getPairing(userId: string): Promise<PairingDto> {
    const { data: users, error } = await this.db
      .from("users")
      .select("id, email, display_name, avatar_url, time_zone, partner_id")
      .returns<UserRow[]>();
    if (error) throw error;
    const me = users.find((u) => u.id === userId);
    if (!me) throw new UnauthorizedError();

    const partner = me.partner_id ? users.find((u) => u.id === me.partner_id) : undefined;
    if (partner) {
      const { data: invite } = await this.db
        .from("pair_invites")
        .select("used_at")
        .not("used_at", "is", null)
        .or(
          `and(inviter_id.eq.${me.id},used_by.eq.${partner.id}),and(inviter_id.eq.${partner.id},used_by.eq.${me.id})`,
        )
        .order("used_at", { ascending: false })
        .limit(1)
        .maybeSingle<{ used_at: string }>();
      return {
        paired: true,
        partner: {
          id: partner.id,
          displayName: partner.display_name,
          avatarUrl: partner.avatar_url,
          timeZone: partner.time_zone,
          maskedEmail: maskEmail(partner.email),
        },
        pairedAt: invite?.used_at ?? null,
        invite: null,
      };
    }

    const invite = await this.inviteFrom("ensure_invite");
    return { paired: false, partner: null, pairedAt: null, invite };
  }

  /** UC-39: closes older codes and creates one valid for 24 hours. */
  createInvite(): Promise<InviteCodeDto> {
    return this.inviteFrom("create_invite");
  }

  private async inviteFrom(fn: "create_invite" | "ensure_invite"): Promise<InviteCodeDto> {
    const { data, error } = await this.db.rpc(fn);
    if (error) throw error;
    throwForStatus(data.status);
    return { code: data.code, expiresAt: new Date(data.expires_at).toISOString() };
  }

  /** UC-40 step 3: the inviter's name and avatar, without pairing. */
  async previewInvite(code: string): Promise<PartnerDto> {
    const { data, error } = await this.db.rpc("preview_invite", { p_code: code });
    if (error) throw error;
    throwForStatus(data.status);
    const p = data.partner;
    return { id: p.id, displayName: p.display_name, avatarUrl: p.avatar_url, timeZone: p.time_zone };
  }

  /** UC-40 step 6: links both users in one transaction. */
  async pair(userId: string, code: string): Promise<PairingDto> {
    const { data, error } = await this.db.rpc("pair_users", { p_code: code });
    if (error) throw error;
    throwForStatus(data.status);
    return this.getPairing(userId);
  }

  /** UC-41: ends the pair for both users. */
  async unpair(): Promise<PairingDto> {
    const { error } = await this.db.rpc("unpair_users");
    if (error) throw error;
    return { paired: false, partner: null, pairedAt: null, invite: null };
  }
}
