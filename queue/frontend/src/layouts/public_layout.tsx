import Link from "next/link";
import type { ReactNode } from "react";
import { IconButton } from "@/components/common/icon_button";
import { Logo } from "@/components/common/logo";
import { APP_NAME } from "@/config/app_config";
import { use_theme } from "@/state/theme_context";

export function PublicLayout({ children, bar = true }: { children: ReactNode; bar?: boolean }) {
  const { theme, toggle } = use_theme();
  return (
    <>
      <a href="#main" className="skip_link">Skip to Content</a>
      {bar ? (
        <header className="public_bar">
          <Link href="/" className="brand" aria-label={`${APP_NAME} home`}>
            <Logo size={34} />
            <span className="brand_name">{APP_NAME}</span>
          </Link>
          <IconButton icon={theme === "dark" ? "sun" : "moon"} label={theme === "dark" ? "Use Light Theme" : "Use Dark Theme"} onClick={toggle} />
        </header>
      ) : null}
      <main id="main" className="public_frame">{children}</main>
    </>
  );
}
