import type { Metadata, Viewport } from "next";
import { SerwistProvider } from "@serwist/turbopack/react";
import { SHORT_NAME } from "@/constants/app";
import { DEFAULT_PALETTE } from "@/constants/palettes";
import { Analytics } from "@/components/analytics";
import { Providers } from "@/components/providers";
import { LANGUAGE_BOOT_SCRIPT } from "@/i18n/saved-language";
import { vi } from "@/i18n/vi";
import { PALETTE_BOOT_SCRIPT } from "@/lib/palette-storage";
import { beVietnam } from "./font";
import "./globals.css";

export const metadata: Metadata = {
  // The title is in the language of whoever looks at it: see `PageTitle`.
  description: vi.app.about,
  appleWebApp: { capable: true, title: SHORT_NAME, statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      data-palette={DEFAULT_PALETTE}
      suppressHydrationWarning
      className={`${beVietnam.variable} h-full antialiased`}
    >
      <head>
        {/* Applies the saved palette and language before the first paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: PALETTE_BOOT_SCRIPT + LANGUAGE_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* Back online, each screen reads its data again. Loading the whole page again would stop the music of a
            focus session and lose what is being typed. */}
        <SerwistProvider swUrl="/serwist/sw.js" cacheOnNavigation={false} reloadOnOnline={false}>
          <Providers>{children}</Providers>
        </SerwistProvider>
        <Analytics />
      </body>
    </html>
  );
}
