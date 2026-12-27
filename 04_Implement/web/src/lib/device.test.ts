import { afterEach, describe, expect, it, vi } from "vitest";
import { addDevice, removeDevice } from "@/services/device";
import { deviceState, turnOff, turnOn } from "./device";

vi.mock("@/services/device", () => ({ addDevice: vi.fn(async () => null), keepDevice: vi.fn(), removeDevice: vi.fn(async () => null) }));

const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

/** A browser as far as reminders go. Without `permission` it has no notifications. */
function browser({ userAgent = CHROME, homeScreen = false, permission, subscribed = false, answer = "granted" }: {
  userAgent?: string;
  homeScreen?: boolean;
  permission?: NotificationPermission;
  subscribed?: boolean;
  answer?: NotificationPermission;
}) {
  let current: { endpoint: string } | null = null;
  const subscribe = () => {
    const it = { endpoint: "https://fcm.googleapis.com/x", toJSON: () => ({ endpoint: it.endpoint }), unsubscribe: async () => (current = null) };
    return (current = it);
  };
  if (subscribed) subscribe();
  const pushManager = { getSubscription: async () => current, subscribe: async () => subscribe() };
  const notification = { permission, requestPermission: async () => (notification.permission = answer) };
  vi.stubGlobal("window", permission ? { PushManager: {}, Notification: notification } : {});
  vi.stubGlobal("Notification", notification);
  vi.stubGlobal("matchMedia", () => ({ matches: homeScreen }));
  vi.stubGlobal("navigator", {
    userAgent,
    maxTouchPoints: 5,
    serviceWorker: { ready: Promise.resolve({ pushManager }), getRegistration: async () => ({ pushManager }) },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("this device", () => {
  it("is on or off", async () => {
    browser({ permission: "default" });
    expect(await deviceState()).toBe("off");
    browser({ permission: "granted", subscribed: true });
    expect(await deviceState()).toBe("on");
    // Allowed, but turned off in the app.
    browser({ permission: "granted" });
    expect(await deviceState()).toBe("off");
  });

  it("says why it cannot be", async () => {
    browser({ permission: "denied", subscribed: true });
    expect(await deviceState()).toBe("blocked-by-browser");
    browser({ permission: "denied", userAgent: ANDROID });
    expect(await deviceState()).toBe("blocked-by-browser");
    browser({ permission: "denied", userAgent: ANDROID, homeScreen: true });
    expect(await deviceState()).toBe("blocked-by-phone");
    browser({ permission: "denied", userAgent: SAFARI, homeScreen: true });
    expect(await deviceState()).toBe("blocked-by-phone");
    browser({ userAgent: SAFARI });
    expect(await deviceState()).toBe("browser-of-iphone");
    browser({ userAgent: SAFARI, homeScreen: true }); // before iOS 16.4
    expect(await deviceState()).toBe("impossible");
    browser({});
    expect(await deviceState()).toBe("impossible");
  });

  it("is turned on, and the server knows it", async () => {
    browser({ permission: "default" });
    expect(await turnOn()).toBe("on");
    expect(addDevice).toHaveBeenCalledWith({ endpoint: "https://fcm.googleapis.com/x" });
    expect(await deviceState()).toBe("on");
  });

  it("stays off when the person says no or the server does", async () => {
    browser({ permission: "default", answer: "denied" });
    expect(await turnOn()).toBe("blocked-by-browser");
    expect(addDevice).not.toHaveBeenCalled();
    browser({ permission: "default" });
    vi.mocked(addDevice).mockRejectedValueOnce(new Error("MSG16"));
    await expect(turnOn()).rejects.toThrow("MSG16");
    expect(await deviceState()).toBe("off");
  });

  it("is turned off, offline too", async () => {
    browser({ permission: "granted", subscribed: true });
    vi.mocked(removeDevice).mockRejectedValueOnce(new Error("offline"));
    expect(await turnOff()).toBe("off");
    expect(await deviceState()).toBe("off");
    // What was not on needs no request.
    vi.clearAllMocks();
    await turnOff();
    expect(removeDevice).not.toHaveBeenCalled();
  });
});
