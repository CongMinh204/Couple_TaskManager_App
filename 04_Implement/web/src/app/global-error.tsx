"use client";

import { savedPalette } from "@/lib/palette-storage";
import AppError from "./error";
import { beVietnam } from "./font";
import "./globals.css";

/** The root layout itself broke: this takes its place, so it needs its own document. */
export default function GlobalError({ error }: { error: unknown }) {
  return (
    <html lang="vi" data-palette={savedPalette()} className={`${beVietnam.variable} h-full antialiased`}>
      <head>
        <title>Cúp pồ</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </head>
      <body className="flex min-h-full flex-col">
        <AppError error={error} />
      </body>
    </html>
  );
}
