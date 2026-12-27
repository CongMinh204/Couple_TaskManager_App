import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { withSerwist } from "@serwist/turbopack";

// Which version of the app a report comes from. Vercel sets both.
const release = process.env.VERCEL_GIT_COMMIT_SHA ?? "";
const deployment = process.env.VERCEL_ENV ?? "local";

// What the answers of the server look like, as a short code. A version of the app in which they look different does not
// read those that an older one has left on the device (src/lib/kept-answers.ts).
const answers = createHash("sha256");
for (const folder of ["src/server/dtos", "src/shared", "src/hooks"]) {
  for (const { name } of readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isFile())) {
    answers.update(readFileSync(`${folder}/${name}`));
  }
}

// Sent with every answer. The app is never shown inside another site, and uses no camera, microphone or place.
const protection = [
  { key: "x-content-type-options", value: "nosniff" },
  { key: "x-frame-options", value: "DENY" },
  { key: "content-security-policy", value: "frame-ancestors 'none'" },
  { key: "referrer-policy", value: "strict-origin-when-cross-origin" },
  { key: "permissions-policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_RELEASE: release,
    NEXT_PUBLIC_DEPLOYMENT: deployment,
    NEXT_PUBLIC_ANSWERS: answers.digest("hex").slice(0, 12),
  },
  // Cache Components is off: with it on, the Serwist route ignores its
  // `dynamic = "force-static"` export and would bundle the service worker with
  // esbuild at request time on Vercel. Data is fetched on the client with
  // TanStack Query (SDD 1.2.1), so this app does not rely on Cache Components.
  cacheComponents: false,
  // The tabs are the same for everyone, and are fetched before they are opened. For an hour they open from memory, also
  // without a connection; after that from what the service worker keeps (src/app/sw.ts), or a newer version of the app.
  experimental: { staleTimes: { static: 3600 } },
  // Only while developing: at the left it would cover the user's picture, which opens the menu.
  devIndicators: { position: "bottom-right" },
  async redirects() {
    return [
      { source: "/", destination: "/tasks", permanent: false },
      // Settings used to be pages; now they are a window over any screen, named by the hash.
      { source: "/settings", destination: "/tasks#settings", permanent: false },
      { source: "/settings/labels", destination: "/tasks#settings/labels", permanent: false },
      { source: "/pairing", destination: "/tasks#settings/pairing", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: protection },
      // A song never changes under its name, so a device downloads it once.
      { source: "/music/:song.mp3", headers: [{ key: "cache-control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const config = withSerwist(nextConfig);

// Error reports (README, E1-E3). Without the address of Sentry, as on a computer, the app is built as if they were not
// there. With the token of Sentry too, a build sends it the source maps, so that a report shows the lines of src/, and
// removes them from the website.
export default process.env.NEXT_PUBLIC_SENTRY_DSN
  ? withSentryConfig(config, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      release: { name: release || undefined, setCommits: false },
      sourcemaps: { delete: true },
      // A report without line numbers is better than a new version that cannot be released.
      errorHandler: (error) => console.warn("Sentry got no source maps:", error.message),
      // Only errors: nothing is measured, and Sentry learns nothing about the builds.
      telemetry: false,
      tunnelRoute: false,
      routeManifestInjection: false,
      buildTimeInstrumentation: false,
      silent: true,
    })
  : config;
