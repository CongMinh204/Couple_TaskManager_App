import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Language } from "@/i18n/languages";
import { textsOf } from "@/i18n/texts";
import { partnerMessage, type PartnerNotice } from "@/server/push/partner-message";
import { sendPush } from "@/server/push/web-push";

/** As long as an invitation is open. */
const KEEP_SECONDS = 10 * 60;

/**
 * Tells the partner what the user has done in the session of both (README, J8). RLS keeps the devices of anyone else
 * back, so `db` is the client that it does not limit; whose partner it is has been checked by the database.
 */
export class PartnerNoticeService {
  constructor(private readonly db: SupabaseClient) {}

  async send(userId: string, notice: PartnerNotice): Promise<void> {
    const { partner_id: partnerId } = notice;
    const [devices, settings, user] = await Promise.all([
      this.db
        .from("push_subscriptions")
        .select("endpoint, p256dh, auth")
        .eq("user_id", partnerId)
        .returns<{ endpoint: string; p256dh: string; auth: string }[]>(),
      this.db
        .from("settings")
        .select("language, partner_nickname")
        .eq("user_id", partnerId)
        .single<{ language: Language; partner_nickname: string | null }>(),
      this.db.from("users").select("display_name").eq("id", userId).single<{ display_name: string }>(),
    ]);
    for (const { error } of [devices, settings, user]) if (error) throw error;

    const name = settings.data!.partner_nickname ?? user.data!.display_name;
    const message = partnerMessage(await textsOf(settings.data!.language), notice, name);
    const gone: string[] = [];
    await Promise.all(
      devices.data!.map(async ({ endpoint, ...keys }) => {
        if ((await sendPush({ endpoint, keys }, message, KEEP_SECONDS)) === "gone") gone.push(endpoint);
      }),
    );
    if (gone.length === 0) return;
    const { error } = await this.db.from("push_subscriptions").delete().in("endpoint", gone);
    if (error) throw error;
  }
}
