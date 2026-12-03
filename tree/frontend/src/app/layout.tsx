import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import { APP_NAME } from "@/config/constants";
import "@/styles/tokens.css";
import "@/styles/base.css";

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: "Follow the frozen food tree from category to pack, then build and save a summary.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const THEME_SCRIPT =
  'try{var t=localStorage.getItem("fp_theme");document.documentElement.dataset.theme=t==="light"||t==="dark"?t:"dark"}catch(e){document.documentElement.dataset.theme="dark"}';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>
        <Script id="theme_init" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <div id="app_root">
          <Providers>{children}</Providers>
        </div>
      </body>
    </html>
  );
}
