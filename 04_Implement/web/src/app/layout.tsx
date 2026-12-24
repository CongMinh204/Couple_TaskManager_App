import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { SerwistProvider } from "@serwist/turbopack/react";
import { DEFAULT_PALETTE } from "@/constants/palettes";
import { Providers } from "@/components/providers";
import { PALETTE_BOOT_SCRIPT } from "@/lib/palette-storage";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Cúp pồ",
  description: "Ứng dụng quản lý công việc cho hai người",
  appleWebApp: { capable: true, title: "Cúp pồ", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#F1EAD7",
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
        {/* Applies the saved palette before the first paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: PALETTE_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* Back online, each screen reads its data again. Loading the whole page again would stop the music of a
            focus session and lose what is being typed. */}
        <SerwistProvider swUrl="/serwist/sw.js" reloadOnOnline={false}>
          <Providers>{children}</Providers>
        </SerwistProvider>
      </body>
    </html>
  );
}
