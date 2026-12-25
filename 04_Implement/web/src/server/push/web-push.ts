import "server-only";
import { sendNotification, setVapidDetails, WebPushError } from "web-push";
import { reportProblem } from "@/server/http/report-problem";
import { serverEnv } from "@/shared/config/server-env";

export interface PushTarget {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushMessage {
  title: string;
  body?: string;
  url?: string;
  tag?: string;
}

export type PushResult = "sent" | "gone" | "failed";

let configured = false;

/**
 * Sends one Web Push message. Returns "gone" when the push service answers
 * 404 or 410, so the caller deletes the subscription (BR-23).
 */
export async function sendPush(target: PushTarget, message: PushMessage): Promise<PushResult> {
  if (!configured) {
    const env = serverEnv();
    setVapidDetails(env.VAPID_SUBJECT, env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
    configured = true;
  }
  try {
    await sendNotification(target, JSON.stringify(message), { TTL: 60 * 60, urgency: "high" });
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
