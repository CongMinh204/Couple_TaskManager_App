/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { NetworkOnly, Serwist } from "serwist";
import { APP_NAME } from "../constants/app";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // A stored answer has the server's clock of that moment: the countdown would be wrong by its age (BR-24).
    {
      matcher: ({ sameOrigin, url }) => sameOrigin && ["/api/timer/active", "/api/timer/partner"].includes(url.pathname),
      handler: new NetworkOnly(),
    },
    // The address of a picture changes with it, so the browser's own cache keeps it.
    { matcher: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith("/api/avatars/"), handler: new NetworkOnly() },
    ...defaultCache,
  ],
});

/** Payload sent by the server (see src/server/push). */
interface PushPayload {
  title: string;
  body?: string;
  url?: string;
  tag?: string;
}

self.addEventListener("push", (event) => {
  let payload: PushPayload = { title: APP_NAME };
  try {
    if (event.data) payload = event.data.json() as PushPayload;
  } catch {
    payload = { title: APP_NAME, body: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: payload.tag,
      data: { url: payload.url ?? "/" },
    }),
  );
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
