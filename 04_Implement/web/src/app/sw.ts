/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, RouteHandlerCallbackOptions, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";
import { APP_NAME, PUSHED } from "../constants/app";
import { isReached } from "../lib/connection";
import { ANY_ID, KEEP_PAGES, KEPT_PAGES, keptPageOf, PAGES } from "../lib/kept-pages";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

/** The files that every page needs: they are downloaded together with this worker. */
const files = self.__SW_MANIFEST ?? [];
/** One of them tells the version of the app. */
const version =
  files.map((file) => /\/static\/([^/]+)\/_buildManifest\.js$/.exec(typeof file === "string" ? file : file.url)?.[1]).find(Boolean) ?? "";
const pagesName = KEPT_PAGES + version;

/** How long a page may be silent before the server is asked for a small file as well, and how long that may take. */
const SILENT_MS = 2500;
const PATIENCE_MS = 2500;
/** How long it may be in the minute after the connection was lost. */
const SOON_MS = 500;
let lostAt = -Infinity;

/** An answer of the server, or an error once it is clear that there is no connection. One that only takes long is waited for. */
async function inTime(answer: Promise<Response>): Promise<Response> {
  let isHere = false;
  const here = () => {
    isHere = true;
    lostAt = -Infinity;
  };
  // Also when it comes too late there is a connection.
  answer.then(here, () => undefined);
  const watch = async () => {
    const wasLost = Date.now() - lostAt < 60_000;
    await new Promise((resolve) => setTimeout(resolve, wasLost ? SOON_MS : SILENT_MS));
    if (isHere || (!wasLost && (await isReached(PATIENCE_MS)))) return answer;
    throw new Error("no answer");
  };
  try {
    return await Promise.race([answer, watch()]);
  } catch (error) {
    lostAt = Date.now();
    throw error;
  }
}

async function openPage({ event, request, url }: RouteHandlerCallbackOptions): Promise<Response> {
  const { preloadResponse } = event as FetchEvent;
  const answer = Promise.resolve(preloadResponse as Promise<Response | undefined>).then((early) => early ?? fetch(request));
  const kept = keptPageOf(url.pathname);
  // Where the browser gives no room there are none.
  if (!kept || !(await caches.has(pagesName).catch(() => false))) return answer;
  return inTime(answer).catch(async () => {
    const page = await (await caches.open(pagesName)).match(kept.page);
    if (!page) return answer;
    if (kept.id) return new Response((await page.text()).replaceAll(ANY_ID, kept.id), page);
    return kept.page === url.pathname ? page : Response.redirect(kept.page);
  });
}

/** Has the pages of this version from the server, unless they are there. Each page that opens the app asks for it. */
async function keepPages() {
  const store = await caches.open(pagesName);
  for (const page of PAGES) {
    if (await store.match(page)) continue;
    const answer = await fetch(page);
    const html = await answer.text();
    // Signed out by now, or the server has a newer version: that one brings its own worker.
    if (!answer.ok || answer.redirected || !html.includes(version)) return;
    const headers = new Headers(answer.headers);
    for (const name of ["content-encoding", "content-length", "vary"]) headers.delete(name);
    await store.put(page, new Response(html.replace("<html", "<html data-kept"), { headers }));
  }
}

self.addEventListener("message", (event) => {
  if ((event.data as { type?: string } | null)?.type !== KEEP_PAGES) return;
  // Who says so has a connection.
  lostAt = -Infinity;
  if (version) event.waitUntil(keepPages());
});

// Pages of an older version, and what the worker kept before it had `kept-pages`.
self.addEventListener("activate", (event) => {
  const isOurs = (name: string) => name === pagesName || /^(serwist-precache|kept-answers)-/.test(name);
  event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((name) => !isOurs(name)).map((name) => caches.delete(name)))));
});

const serwist = new Serwist({
  precacheEntries: files,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  // Everything else goes to the server as if there were no worker: the app keeps the answers itself (kept-answers.ts).
  // While developing nothing is kept.
  runtimeCaching:
    process.env.NODE_ENV === "production"
      ? [
          { matcher: ({ sameOrigin, request }) => sameOrigin && request.mode === "navigate", handler: openPage },
          // On the way from one screen to another. When it stays out, Next.js opens the page anew, and so from here.
          {
            matcher: ({ sameOrigin, request: { headers } }) => sameOrigin && headers.has("rsc") && !headers.has("next-router-prefetch"),
            handler: ({ request }) => inTime(fetch(request)),
          },
        ]
      : defaultCache,
});

/** Payload sent by the server (see src/server/push). */
interface PushPayload {
  title: string;
  body?: string;
  url?: string;
  tag?: string;
  renotify?: boolean;
}

async function tellPages() {
  const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const page of pages) page.postMessage({ type: PUSHED });
}

self.addEventListener("push", (event) => {
  let payload: PushPayload = { title: APP_NAME };
  try {
    if (event.data) payload = event.data.json() as PushPayload;
  } catch {
    payload = { title: APP_NAME, body: event.data?.text() };
  }
  const options: NotificationOptions & { renotify?: boolean } = {
    body: payload.body,
    icon: "/icons/icon-192.png",
    // Android has it at the top of the screen, and shows only its shape.
    badge: "/icons/badge-96.png",
    tag: payload.tag,
    renotify: payload.renotify,
    data: { url: payload.url ?? "/" },
  };
  event.waitUntil(Promise.all([self.registration.showNotification(payload.title, options), tellPages()]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data as { url?: string } | undefined)?.url ?? "/";
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if ("focus" in client) {
          await client.navigate(url).catch(() => undefined);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});

// The browser streams the songs itself, in parts: a service worker in between breaks that on iPhones.
self.addEventListener("fetch", (event) => {
  if (new URL(event.request.url).pathname.startsWith("/music/")) event.stopImmediatePropagation();
});

serwist.addEventListeners();
