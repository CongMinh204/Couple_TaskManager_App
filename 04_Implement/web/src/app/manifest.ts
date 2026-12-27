import type { MetadataRoute } from "next";
import { APP_NAME, SHORT_NAME } from "@/constants/app";
import { DEFAULT_PALETTE, PALETTES } from "@/constants/palettes";
import { vi } from "@/i18n/vi";

export default function manifest(): MetadataRoute.Manifest {
  const paper = PALETTES[DEFAULT_PALETTE].bar[1];
  return {
    name: APP_NAME,
    short_name: SHORT_NAME,
    description: vi.app.about,
    lang: vi.language,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: paper,
    theme_color: paper,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
