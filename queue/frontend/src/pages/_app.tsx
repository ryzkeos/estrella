import type { AppProps } from "next/app";
import Head from "next/head";
import { ToastProvider } from "@/components/common/toast";
import { AuthProvider } from "@/state/auth_context";
import { ThemeProvider } from "@/state/theme_context";
import "@/styles/tokens.css";
import "@/styles/global.css";
import "@/styles/components.css";
import "@/styles/pages.css";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Head>
            <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
            <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
            <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
            <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
            <meta name="theme-color" content="#0b0b0d" />
            <title>Queue Teller</title>
          </Head>
          <Component {...pageProps} />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
