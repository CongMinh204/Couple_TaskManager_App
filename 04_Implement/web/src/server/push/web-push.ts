import "server-only";
import { sendNotification, setVapidDetails, WebPushError } from "web-push";
import { reportProblem } from "@/server/http/report-problem";
import { serverEnv } from "@/shared/config/server-env";
import { isPushService } from "@/shared/push-schema";

export interface PushTarget {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushMessage {
  title: string;
  body?: string;
  url?: string;
  /** Takes the place of the one before it with the same. */
  tag?: string;
  /** Is heard although it does. */
  renotify?: boolean;
}

export type PushResult = "sent" | "gone" | "failed";

let configured = false;

/**
 * Sends one Web Push message, which the push service keeps for `keep` seconds while the device is offline. Returns
 * "gone" when it answers 404 or 410, so the caller deletes the subscription (BR-23). An address that is no push service
 * is no device either.
 */
export async function sendPush(target: PushTarget, message: PushMessage, keep = 60 * 60): Promise<PushResult> {
  if (!isPushService(target.endpoint)) return "gone";
  if (!configured) {
    const env = serverEnv();
    setVapidDetails(env.VAPID_SUBJECT, env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
    configured = true;
  }
  try {
    await sendNotification(target, JSON.stringify(message), { TTL: keep, urgency: "high", timeout: 10_000 });
    return "sent";
  } catch (error) {
    if (error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410)) {
      return "gone";
    }
    console.error("push failed", error instanceof WebPushError ? error.statusCode : error);
    await reportProblem(error);
    return "failed";
  }
}
