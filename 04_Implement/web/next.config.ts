import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

const nextConfig: NextConfig = {
  // Cache Components is off: with it on, the Serwist route ignores its
  // `dynamic = "force-static"` export and would bundle the service worker with
  // esbuild at request time on Vercel. Data is fetched on the client with
  // TanStack Query (SDD 1.2.1), so this app does not rely on Cache Components.
  cacheComponents: false,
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
    // A song never changes under its name, so a device downloads it once.
    return [{ source: "/music/:song.mp3", headers: [{ key: "cache-control", value: "public, max-age=31536000, immutable" }] }];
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

export default withSerwist(nextConfig);
