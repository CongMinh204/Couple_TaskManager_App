import { createSerwistRoute } from "@serwist/turbopack";

// Builds and serves the service worker (src/app/sw.ts) at /serwist/sw.js.
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
  // Everything in public/ is downloaded when the app is installed; not 30 MB of music.
  globIgnores: ["**/node_modules/**/*", "public/music/**/*"],
});
