import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { textsOf } from "@/i18n/texts";
import { sendPush } from "@/server/push/web-push";
import { NotDeliveredError } from "@/shared/errors/app-errors";
import type { PushSubscriptionRequest } from "@/shared/push-schema";
import { SettingsService } from "./settings-service";

/** The devices that get the reminders of a person (UC-18). */
export class DeviceService {
  constructor(private readonly db: SupabaseClient) {}

  /** Turns the reminders on. The device gets its first notification at once; one that cannot be reached is not kept. */
  async turnOn(userId: string, device: PushSubscriptionRequest): Promise<void> {
    await this.keep(device);
    const { settings } = await new SettingsService(this.db).getSettings(userId);
    const { reminders } = await textsOf(settings.language);
    const result = await sendPush(device, { ...reminders.turnedOn, url: "/tasks", tag: "on" });
    if (result !== "sent") {
      await this.turnOff(device.endpoint);
      throw new NotDeliveredError();
    }
  }

  /** The device still gets reminders. From now on those of the caller, whoever had it before. */
  async keep({ endpoint, keys }: PushSubscriptionRequest): Promise<void> {
    const { error } = await this.db.rpc("save_push_subscription", { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth });
    if (error) throw error;
  }

  async turnOff(endpoint: string): Promise<void> {
    const { error } = await this.db.rpc("delete_push_subscription", { p_endpoint: endpoint });
    if (error) throw error;
  }
}
