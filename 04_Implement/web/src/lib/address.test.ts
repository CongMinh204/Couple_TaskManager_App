import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const SITE = "https://cuppo.test";

/** A history as the browser has it: Back happens a little later than it was asked for. */
function browser(path: string) {
  const entries: { state: unknown; url: string }[] = [{ state: null, url: SITE + path }];
  let at = 0;
  let asked = 0;
  const window = Object.assign(new EventTarget(), {
    location: {
      get href() {
        return entries[at].url;
      },
    },
    history: {
      get state() {
        return entries[at].state;
      },
      pushState: (state: unknown, _: string, to: string) => entries.splice(++at, entries.length, { state, url: to }),
      replaceState: (state: unknown, _: string, to: string) => (entries[at] = { state, url: to }),
      go: (steps: number) => (asked += steps),
    },
  });
  return {
    window,
    /** What was handed to the history, without the site. */
    url: () => entries[at].url.replace(SITE, ""),
    settle: () => {
      at += asked;
      asked = 0;
      window.dispatchEvent(new Event("popstate"));
    },
  };
}

describe("address", () => {
  let page: ReturnType<typeof browser>;
  let address: typeof import("./address");
  beforeEach(async () => {
    vi.resetModules();
    page = browser("/tasks");
    vi.stubGlobal("window", page.window);
    address = await import("./address");
    address.openAt("window", "#settings");
    address.openAt("popup", "#settings/bell");
  });
  afterEach(() => vi.unstubAllGlobals());

  it("names the page of a layer too, for the service worker", () => {
    expect(page.url()).toBe("/tasks#settings/bell");
    address.changeTo("?period=week");
    expect(page.url()).toBe("/tasks?period=week");
  });

  it("goes one step back for each layer", () => {
    address.closeLayer("popup", "#settings");
    page.settle();
    expect(page.url()).toBe("/tasks#settings");
    address.closeLayer("window", "/tasks");
    page.settle();
    expect(page.url()).toBe("/tasks");
  });

  it("closes what was opened after a layer too", () => {
    address.closeLayer("window", "/tasks");
    page.settle();
    expect(page.url()).toBe("/tasks");
  });

  it("does not go too far when two layers close at once, or one closes twice", () => {
    address.openAt("popup", "#settings/songs");
    address.closeLayer("popup", "#settings");
    address.closeLayer("popup", "#settings");
    address.closeLayer("window", "/tasks");
    page.settle();
    expect(page.url()).toBe("/tasks");
  });

  it("puts the address behind a loaded one in its place", () => {
    page.window.history.replaceState(null, "", `${SITE}/tasks#settings/bell`);
    address.closeLayer("popup", "#settings");
    expect(page.url()).toBe("/tasks#settings");
  });
});
