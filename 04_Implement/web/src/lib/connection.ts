/**
 * Whether the app reaches its server (UC-38; README, O2). The browser only knows whether there is a network, and one
 * behind a VPN or in a tunnel can swallow everything without a word. So what counts is an answer: when a request fails,
 * or stays without one for some seconds, the app asks for a small file, and so it finds out later that it is back.
 */
const QUESTION = "/manifest.webmanifest";
/** How long a request may be silent before that question. */
const SILENT_MS = 3000;
/** How long its answer may take: a slow connection is better than none, so that one is given more time to come back. */
const PATIENCE_MS = 5000;
const PATIENCE_OFFLINE_MS = 8000;
/** On the way from one network to another, and when a phone wakes up, everything fails for a moment. */
const MOMENT_MS = 1000;
/** How often an app on the screen asks whether the connection is back. */
const AGAIN_MS = 10_000;

/** The service worker marks a page that it had to take from its store (kept-pages.ts). */
let offline = typeof document !== "undefined" && document.documentElement.hasAttribute("data-kept");
let answeredAt = 0;
let asking: Promise<void> | undefined;
let again: ReturnType<typeof setTimeout> | undefined;
const watching = new Set<() => void>();

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const isOffline = () => offline;

export function watchConnection(onChange: () => void) {
  watching.add(onChange);
  return () => void watching.delete(onChange);
}

function set(now: boolean) {
  if (now === offline) return;
  offline = now;
  watching.forEach((onChange) => onChange());
}

/** Any answer comes from the server, also a refusal. */
function answered() {
  answeredAt = Date.now();
  clearTimeout(again);
  set(false);
}

/** Whether the server says anything within this time. */
export async function isReached(within: number): Promise<boolean> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), within);
  try {
    await fetch(QUESTION, { method: "HEAD", cache: "no-store", signal: stop.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

const ask = () => isReached(offline ? PATIENCE_OFFLINE_MS : PATIENCE_MS);

/** Finds out how it is now. */
export function checkConnection(): Promise<void> {
  asking ??= (async () => {
    const since = Date.now();
    let isBack = await ask();
    const took = Date.now() - since;
    // Longer than it may take: the device was asleep.
    if (!isBack && !offline && (took < MOMENT_MS || took > 2 * PATIENCE_MS)) {
      await pause(MOMENT_MS);
      isBack = await ask();
    }
    // Something else may have been answered in the meantime.
    if (isBack || answeredAt >= since) return answered();
    // In the background a phone cuts off its apps. Once one is seen again its screens ask anew.
    if (document.visibilityState === "hidden") return;
    set(true);
    clearTimeout(again);
    again = setTimeout(() => document.visibilityState === "visible" && void checkConnection(), AGAIN_MS);
  })().finally(() => {
    asking = undefined;
  });
  return asking;
}

/** Listens to what the browser knows, from the start of the app. */
export function followConnection() {
  const check = () => void checkConnection();
  const whenSeen = () => {
    if (offline && document.visibilityState === "visible") check();
  };
  window.addEventListener("offline", check);
  window.addEventListener("online", whenSeen);
  document.addEventListener("visibilitychange", whenSeen);
  if (offline || !navigator.onLine) check();
  return () => {
    window.removeEventListener("offline", check);
    window.removeEventListener("online", whenSeen);
    document.removeEventListener("visibilitychange", whenSeen);
    clearTimeout(again);
  };
}

/** What `fetch` itself throws without a network. */
const lost = () => new TypeError("Failed to fetch");

/** `fetch` for our own server, which gives up as soon as it is clear that there is no connection. */
export async function reach(path: string, init: RequestInit = {}): Promise<Response> {
  const isChange = (init.method ?? "GET") !== "GET";
  // Whoever saves something wants to know whether the connection is back.
  if (offline && isChange) await Promise.race([checkConnection(), pause(SILENT_MS)]);
  if (offline) throw lost();

  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const silence = new Promise<never>((_, reject) => {
    timer = setTimeout(async () => {
      await checkConnection();
      if (!offline) return;
      reject(lost());
      // It says that it was not saved, so it must not be saved later. A late answer to a question is welcome.
      if (isChange) stop.abort();
    }, SILENT_MS);
  });
  const answer = fetch(path, { ...init, signal: stop.signal });
  answer.then(answered, () => undefined);
  try {
    return await Promise.race([answer, silence]);
  } catch (error) {
    // Whoever is told that it failed looks at why.
    if (!offline) await checkConnection();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
