import { expect, it } from "vitest";
import { isPushService, pushSubscriptionSchema } from "./push-schema";

const accepts = (endpoint: string) =>
  pushSubscriptionSchema.safeParse({ endpoint, expirationTime: null, keys: { p256dh: "BNcRd-_x", auth: "tBHI" } }).success;

it("knows the push services of the browsers", () => {
  expect(accepts("https://fcm.googleapis.com/fcm/send/abc:APA91b")).toBe(true);
  expect(accepts("https://jmt17.google.com/fcm/send/abc")).toBe(true);
  expect(accepts("https://updates.push.services.mozilla.com/wpush/v2/gAAA")).toBe(true);
  expect(accepts("https://web.push.apple.com/QGuQyavXutnMH")).toBe(true);
  expect(accepts("https://wns2-sg2p.notify.windows.com/w/?token=BQYAAAB")).toBe(true);
});

it("sends to nothing else", () => {
  expect(accepts("http://fcm.googleapis.com/fcm/send/abc")).toBe(false);
  expect(accepts("https://169.254.169.254/latest/meta-data")).toBe(false);
  expect(accepts("https://localhost:3000/api")).toBe(false);
  expect(accepts("https://fcm.googleapis.com.evil.test/x")).toBe(false);
  expect(accepts("https://evilgoogle.com/x")).toBe(false);
  expect(accepts("https://google.com@evil.test/x")).toBe(false);
  expect(isPushService("https://169.254.169.254/latest/meta-data")).toBe(false);
  expect(isPushService("https://web.push.apple.com/QGuQyavXutnMH")).toBe(true);
});
