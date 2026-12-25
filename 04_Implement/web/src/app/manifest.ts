import type { MetadataRoute } from "next";
import { DEFAULT_PALETTE, PALETTES } from "@/constants/palettes";

export default function manifest(): MetadataRoute.Manifest {
  const paper = PALETTES[DEFAULT_PALETTE].bar[1];
  return {
    name: "Cúp pồ",
    short_name: "Cúp pồ",
    description: "Ứng dụng quản lý công việc cho hai người",
    lang: "vi",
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
