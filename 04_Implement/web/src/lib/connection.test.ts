import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Network = "good" | "none" | "silent";

/** The app in a page, and a network that answers, refuses at once or says nothing. */
async function app(network: Network, { kept = false, onLine = network !== "none" } = {}) {
  const now = { network, asked: [] as string[] };
  const page = new EventTarget() as EventTarget & Record<string, unknown>;
  Object.assign(page, { visibilityState: "visible", documentElement: { hasAttribute: () => kept } });
  const browser = { onLine };
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("navigator", browser);
  vi.stubGlobal("fetch", (path: string, { method = "GET", signal }: RequestInit = {}) => {
    now.asked.push(`${method} ${path}`);
    if (now.network === "good") return Promise.resolve(new Response("{}"));
    if (now.network === "none") return Promise.reject(new TypeError("Failed to fetch"));
    return new Promise((_, reject) => signal?.addEventListener("abort", () => reject(signal.reason)));
  });
  vi.resetModules();
  return { now, page, browser, ...(await import("./connection")) };
}

const QUESTION = "HEAD /manifest.webmanifest";
const SAVE = { method: "POST" };

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the connection", () => {
  it("is there as long as the server answers, also with an error", async () => {
    const { now, reach, isOffline } = await app("good");
    vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
    expect((await reach("/api/tasks")).status).toBe(500);
    expect(isOffline()).toBe(false);
    expect(now.asked).toEqual([]);
  });

  it("is gone when a request fails, and the two questions after it too", async () => {
    const { now, reach, isOffline } = await app("none");
    const answer = reach("/api/tasks").catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(900);
    expect(isOffline()).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(isOffline()).toBe(true);
    expect(await answer).toBeInstanceOf(TypeError);
    expect(now.asked).toEqual(["GET /api/tasks", QUESTION, QUESTION]);
  });

  it("is still there when all fails only for a moment, as on the way from one network to another", async () => {
    const { now, reach, isOffline } = await app("none");
    const answer = reach("/api/tasks").catch(() => "failed");
    await vi.advanceTimersByTimeAsync(500);
    now.network = "good";
    await vi.advanceTimersByTimeAsync(600);
    expect(await answer).toBe("failed");
    expect(isOffline()).toBe(false);
    expect(now.asked).toEqual(["GET /api/tasks", QUESTION, QUESTION]);
  });

  it("is asked for again when the device fell asleep over the question", async () => {
    const { now, reach, isOffline } = await app("silent");
    void reach("/api/tasks").catch(() => undefined);
    await vi.advanceTimersByTimeAsync(4000);
    vi.setSystemTime(Date.now() + 600_000);
    await vi.advanceTimersByTimeAsync(4500);
    expect(isOffline()).toBe(false);
    now.network = "good";
    await vi.advanceTimersByTimeAsync(600);
    expect(isOffline()).toBe(false);
    expect(now.asked).toEqual(["GET /api/tasks", QUESTION, QUESTION]);
  });

  it("is not given up while nobody looks: in the background a phone cuts off its apps", async () => {
    const { page, reach, isOffline } = await app("none");
    page.visibilityState = "hidden";
    void reach("/api/tasks").catch(() => undefined);
    await vi.advanceTimersByTimeAsync(5000);
    expect(isOffline()).toBe(false);
    page.visibilityState = "visible";
    void reach("/api/tasks").catch(() => undefined);
    await vi.advanceTimersByTimeAsync(1100);
    expect(isOffline()).toBe(true);
  });

  it("is gone when a network swallows everything, and is there when only the answer takes long", async () => {
    const silent = await app("silent");
    const answer = silent.reach("/api/tasks").catch(() => "failed");
    await vi.advanceTimersByTimeAsync(7900);
    expect(silent.isOffline()).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(silent.isOffline()).toBe(true);
    expect(await answer).toBe("failed");

    const slow = await app("good");
    const quick = fetch;
    vi.stubGlobal("fetch", (path: string, init?: RequestInit) =>
      path === "/api/tasks" ? new Promise((ok) => setTimeout(() => ok(new Response("late")), 20_000)) : quick(path, init),
    );
    const late = slow.reach("/api/tasks");
    await vi.advanceTimersByTimeAsync(20_100);
    expect(await (await late).text()).toBe("late");
    expect(slow.isOffline()).toBe(false);
  });

  it("is there when something else is answered while the question waits", async () => {
    const { now, reach, isOffline } = await app("silent");
    void reach("/api/tasks").catch(() => undefined);
    await vi.advanceTimersByTimeAsync(4000);
    expect(now.asked).toContain(QUESTION);
    now.network = "good";
    await reach("/api/habits");
    await vi.advanceTimersByTimeAsync(6000);
    expect(isOffline()).toBe(false);
  });
});

describe("without a connection", () => {
  /** Offline from the start: the service worker gave a kept page. */
  const offline = async (network: Network) => app(network, { kept: true });

  it("nothing is asked of the server, and a change first looks whether it is back", async () => {
    const { now, reach } = await offline("none");
    await expect(reach("/api/tasks")).rejects.toThrow("Failed to fetch");
    expect(now.asked).toEqual([]);
    await expect(reach("/api/tasks", SAVE)).rejects.toThrow("Failed to fetch");
    expect(now.asked).toEqual([QUESTION]);
    now.network = "good";
    expect((await reach("/api/tasks", SAVE)).ok).toBe(true);
    expect(now.asked.slice(1)).toEqual([QUESTION, "POST /api/tasks"]);
  });

  it("a change waits no longer than 3 seconds for that", async () => {
    const { reach } = await offline("silent");
    let failed = false;
    reach("/api/tasks", SAVE).catch(() => (failed = true));
    await vi.advanceTimersByTimeAsync(2900);
    expect(failed).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(failed).toBe(true);
  });

  it("a change that was on its way is called back: whoever was told that it failed must not find it saved", async () => {
    const { now } = await app("silent");
    const signals: AbortSignal[] = [];
    const swallow = fetch;
    vi.stubGlobal("fetch", (path: string, init: RequestInit) => {
      if (path !== "/manifest.webmanifest") signals.push(init.signal!);
      return swallow(path, init);
    });
    const { reach } = await import("./connection");
    void reach("/api/tasks", SAVE).catch(() => undefined);
    void reach("/api/tasks").catch(() => undefined);
    await vi.advanceTimersByTimeAsync(8100);
    expect(now.asked).toContain(QUESTION);
    expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
  });

  it("it is asked again every 10 seconds while the app is in front, and at once when it comes back there", async () => {
    const { now, page, followConnection, isOffline, watchConnection } = await offline("none");
    const changes: boolean[] = [];
    watchConnection(() => changes.push(isOffline()));
    const stop = followConnection();
    await vi.advanceTimersByTimeAsync(20_100);
    expect(now.asked).toHaveLength(3);
    page.visibilityState = "hidden";
    await vi.advanceTimersByTimeAsync(60_000);
    expect(now.asked).toHaveLength(3);
    now.network = "good";
    page.visibilityState = "visible";
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(10);
    expect(changes).toEqual([false]);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(now.asked).toHaveLength(4);
    stop();
  });

  it("the browser says so before any request fails", async () => {
    const { now, browser, followConnection, isOffline } = await app("good");
    const stop = followConnection();
    Object.assign(browser, { onLine: false });
    now.network = "none";
    window.dispatchEvent(new Event("offline"));
    await vi.advanceTimersByTimeAsync(1100);
    expect(isOffline()).toBe(true);
    now.network = "good";
    window.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(10);
    expect(isOffline()).toBe(false);
    stop();
  });
});
