import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Kept } from "./kept-answers";

const connection = { offline: false };
vi.mock("./connection", () => ({ isOffline: () => connection.offline, watchConnection: () => () => undefined }));

/** The stores of a browser. The keys of a store are in the order in which they were written, as in a real one. */
function stores() {
  const all = new Map<string, Map<string, Response>>();
  const open = async (name: string) => {
    if (!all.has(name)) all.set(name, new Map());
    const store = all.get(name)!;
    const at = (key: string | { url: string }) => new URL(typeof key === "string" ? key : key.url, "https://app.example").href;
    return {
      put: async (key: string, answer: Response) => {
        store.delete(at(key));
        store.set(at(key), answer);
      },
      match: async (key: string | { url: string }) => store.get(at(key))?.clone(),
      keys: async () => [...store.keys()].map((url) => ({ url })),
      delete: async (key: { url: string }) => store.delete(at(key)),
    };
  };
  return { open, keys: async () => [...all.keys()], delete: async (name: string) => all.delete(name), all };
}

let browser: ReturnType<typeof stores>;

/** The app as it opens: nothing in memory, only what the browser has kept. */
async function open() {
  vi.resetModules();
  const kept = await import("./kept-answers");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, networkMode: "always", persister: kept.orKept } } });
  const stop = kept.keepAnswers(client);
  /** What a screen gets for a question, and what the server would say. */
  const ask = async (queryKey: unknown[], says?: unknown, elsewhere?: (client: QueryClient) => Kept | undefined) => {
    const data = await client
      .fetchQuery({
        queryKey,
        queryFn: async () => (connection.offline ? Promise.reject(new TypeError("Failed to fetch")) : says),
        meta: { elsewhere },
      })
      .catch(() => "failed");
    await vi.advanceTimersByTimeAsync(600);
    return data;
  };
  return { ...kept, client, ask, stop };
}

const names = async () => (await browser.keys()).map((name) => name.replace(/^kept-answers-[^-]+-/, "answers of "));
const questions = () => [...browser.all.values()].flatMap((store) => [...store.keys()].map((url) => decodeURIComponent(new URL(url).pathname.slice(6))));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-27T12:00:00Z") });
  connection.offline = false;
  browser = stores();
  vi.stubGlobal("caches", browser);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the answers of the server", () => {
  it("come back without a connection, with the time at which they were given", async () => {
    const before = await open();
    await before.keepFor("aiden", "linh", before.client);
    expect(await before.ask(["tasks", "groups", "me", "all"], ["Đi chợ"])).toEqual(["Đi chợ"]);

    vi.setSystemTime(new Date("2026-12-28T07:00:00Z"));
    connection.offline = true;
    const after = await open();
    expect(await after.ask(["tasks", "groups", "me", "all"])).toEqual(["Đi chợ"]);
    expect(await after.ask(["habits", "list", "me"])).toBe("failed");
    const state = after.client.getQueryState(["tasks", "groups", "me", "all"])!;
    expect(new Date(state.dataUpdatedAt).toISOString()).toBe("2026-12-27T12:00:00.000Z");
    // Read again as soon as there is a connection.
    expect(state.isInvalidated).toBe(true);
  });

  it("do not stand in for an error of the server", async () => {
    const app = await open();
    await app.keepFor("aiden", undefined, app.client);
    await app.ask(["habits", "list", "me"], ["Uống nước"]);
    const asked = app.client.fetchQuery({ queryKey: ["habits", "list", "me"], queryFn: () => Promise.reject(new Error("500")) });
    await expect(asked).rejects.toThrow("500");
  });

  it("can stand in for one that was never asked for", async () => {
    connection.offline = true;
    const app = await open();
    const inTheList = () => ({ data: { title: "Đi chợ" }, at: 5 });
    expect(await app.ask(["tasks", "one", "7"], undefined, inTheList)).toEqual({ title: "Đi chợ" });
    expect(app.client.getQueryState(["tasks", "one", "7"])!.dataUpdatedAt).toBe(5);
  });

  it("are only those of the people they were about: signing in as someone else, or another partner, deletes them", async () => {
    await browser.open("kept-answers-older-version-aiden-linh");
    await browser.open("serwist-precache-v2");
    const app = await open();
    // Asked before it is known who they are about.
    await app.ask(["session"], { id: "aiden" });
    expect(questions()).toEqual([]);
    await app.keepFor("aiden", "linh", app.client);
    await vi.advanceTimersByTimeAsync(600);
    expect(await names()).toEqual(["serwist-precache-v2", "answers of aiden-linh"]);
    expect(questions()).toEqual(['["session"]']);
    await app.keepFor("aiden", undefined, app.client);
    await vi.advanceTimersByTimeAsync(600);
    expect(await names()).toEqual(["serwist-precache-v2", "answers of aiden-alone"]);
  });

  it("leave the device with who signs out, and so do the pages", async () => {
    const app = await open();
    await app.keepFor("aiden", "linh", app.client);
    await app.ask(["tasks", "groups", "me", "all"], []);
    await browser.open("kept-pages-1");
    await browser.open("serwist-precache-v2");
    // One that comes in just then.
    const late = app.client.fetchQuery({ queryKey: ["habits", "list", "me"], queryFn: async () => [] });
    await app.forgetKept();
    await late;
    await vi.advanceTimersByTimeAsync(600);
    expect(await names()).toEqual(["serwist-precache-v2"]);
  });

  it("are not kept when they were for one moment", async () => {
    const app = await open();
    await app.keepFor("aiden", "linh", app.client);
    for (const key of [["tasks", "search", "chợ"], ["tasks", "completed"], ["pairing"], ["device"], ["labels", "me"]]) await app.ask(key, []);
    expect(questions()).toEqual(['["labels","me"]']);
  });

  it("are the last 60", async () => {
    const app = await open();
    await app.keepFor("aiden", "linh", app.client);
    for (let day = 1; day <= 61; day++) await app.ask(["tasks", "calendar", "me", day], []);
    await app.ask(["tasks", "calendar", "me", 2], ["new"]);
    await app.ask(["tasks", "calendar", "me", 62], []);
    const days = questions().map((question) => (JSON.parse(question) as number[])[3]);
    expect(days).toHaveLength(60);
    expect(days.slice(0, 2)).toEqual([4, 5]);
    expect(days.slice(-2)).toEqual([2, 62]);
  });

  it("are not missed where the browser has no room for them", async () => {
    vi.stubGlobal("caches", { open: () => Promise.reject(new Error("no")), keys: () => Promise.reject(new Error("no")) });
    const app = await open();
    await app.keepFor("aiden", "linh", app.client);
    expect(await app.ask(["labels", "me"], ["Nhà"])).toEqual(["Nhà"]);
    connection.offline = true;
    expect(await app.ask(["labels", "me"])).toEqual(["Nhà"]);
    expect(await app.ask(["settings"])).toBe("failed");
    await app.forgetKept();
  });
});
