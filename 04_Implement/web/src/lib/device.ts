import { addDevice, keepDevice, removeDevice } from "@/services/device";
import type { PushSubscriptionRequest } from "@/shared/push-schema";
import { base64UrlToUint8Array } from "./base64url";
import { isTablet, visitorOf } from "./visitor";

/** Whether this device gets reminders, and if it cannot, why (UC-18). */
export type DeviceState =
  | "on"
  | "off"
  /** The person said no to notifications. A page cannot ask again: it is undone in the settings of the phone, or of the browser. */
  | "blocked-by-phone"
  | "blocked-by-browser"
  /** An iPhone has notifications only for what was put on its home screen. */
  | "browser-of-iphone"
  /** This browser has none, or not in a private window. */
  | "impossible";

const phone = () => (isTablet(navigator) ? "iphone" : visitorOf(navigator.userAgent).phone);
const isOnHomeScreen = () => matchMedia("(display-mode: standalone)").matches;

const within = <T>(ms: number, work: Promise<T>) =>
  Promise.race([work, new Promise<never>((_, stop) => setTimeout(() => stop(new DOMException("no answer", "TimeoutError")), ms))]);

/** The service worker shows the notifications. In a private window of some browsers it never comes. */
const worker = async () =>
  (await navigator.serviceWorker.getRegistration()) ?? within(5000, navigator.serviceWorker.ready).catch(() => undefined);

export async function deviceState(): Promise<DeviceState> {
  if (!("PushManager" in window) || !("Notification" in window) || !("serviceWorker" in navigator)) {
    return phone() === "iphone" && !isOnHomeScreen() ? "browser-of-iphone" : "impossible";
  }
  // What was put on the home screen has its own place in the settings of the phone.
  if (Notification.permission === "denied") return phone() && isOnHomeScreen() ? "blocked-by-phone" : "blocked-by-browser";
  const registration = await worker();
  if (!registration) return "impossible";
  return Notification.permission === "granted" && (await registration.pushManager.getSubscription()) ? "on" : "off";
}

const toRequest = (subscription: PushSubscription) => subscription.toJSON() as PushSubscriptionRequest;

/** Where the push service of the browser is blocked, Chrome goes on trying for minutes. */
const PATIENCE = 30_000;

/** Call it in the press itself: an iPhone asks for nothing any later. */
export async function turnOn(): Promise<DeviceState> {
  if ((await Notification.requestPermission()) !== "granted") return deviceState();
  const { pushManager } = await within(PATIENCE, navigator.serviceWorker.ready);
  // Always a new one: the old one may be what does not work.
  await (await pushManager.getSubscription())?.unsubscribe();
  const asked = pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: base64UrlToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""),
  });
  const subscription = await within(PATIENCE, asked).catch((error) => {
    // It may still come, after the person was told that it did not.
    asked.then((late) => late.unsubscribe()).catch(() => undefined);
    throw error;
  });
  try {
    await addDevice(toRequest(subscription));
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
  return "on";
}

/** Works offline too: the server forgets the device when it can reach it no more (BR-23). */
export async function turnOff(): Promise<DeviceState> {
  const registration = await navigator.serviceWorker?.getRegistration();
  const subscription = await registration?.pushManager?.getSubscription();
  if (subscription) {
    await subscription.unsubscribe();
    await removeDevice(subscription.endpoint).catch(() => undefined);
  }
  return "off";
}

/** Tells the server that this device is still on. It may have forgotten it, or someone else was signed in here before. */
export async function stayOn(): Promise<void> {
  if ((await deviceState()) !== "on") return;
  const subscription = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (subscription) await keepDevice(toRequest(subscription));
}
