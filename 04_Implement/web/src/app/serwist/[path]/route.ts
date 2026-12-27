import { createSerwistRoute } from "@serwist/turbopack";

// Builds and serves the service worker (src/app/sw.ts) at /serwist/sw.js.
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
  // All that is downloaded when the app is installed, and what it needs to open without a connection: the code, the
  // letters and the icons; not 30 MB of music.
  globPatterns: [".next/static/**/*.{js,css,ico,woff2}", "public/icons/**/*"],
});
