import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

const nextConfig: NextConfig = {
  // Cache Components is off: with it on, the Serwist route ignores its
  // `dynamic = "force-static"` export and would bundle the service worker with
  // esbuild at request time on Vercel. Data is fetched on the client with
  // TanStack Query (SDD 1.2.1), so this app does not rely on Cache Components.
  cacheComponents: false,
  async redirects() {
    return [{ source: "/", destination: "/tasks", permanent: false }];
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
