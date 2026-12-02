"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Icon } from "@/components/common/icon";
import { Logo } from "@/components/common/logo";
import { Row } from "@/components/common/row";
import { ProfileMenu } from "@/components/navigation/profile_menu";
import { ThemeToggle } from "@/components/navigation/theme_toggle";
import { APP_NAME, NAV_ITEMS, type NavRole } from "@/config/app_config";
import { format_text } from "@/shared/utils/format_text";
import { use_auth } from "@/state/auth_context";

const BARE_PATHS = ["/login", "/register"];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, status } = use_auth();
  const pathname = usePathname();
  if (BARE_PATHS.includes(pathname)) return <>{children}</>;
  const role: NavRole = user ? user.role : "guest";
  const items = NAV_ITEMS.filter((item) => item.roles.includes(role));
  const is_current = (href: string) => (href === "/" ? pathname === "/" || pathname.startsWith("/concerts") : pathname.startsWith(href));
  return (
    <>
      <a className="skip_link" href="#main_content">Skip To Content</a>
      <header className="app_header">
        <div className="app_header_bar">
          <Link href="/" className="brand" aria-label={APP_NAME}><Logo size={34} /></Link>
          <div className="header_right">
            <ThemeToggle />
            {status === "authenticated" && <ProfileMenu />}
            {status === "guest" && (
              <Row justify="end" className="guest_actions">
                <Link href="/login" className="button button_secondary">Log In</Link>
                <Link href="/register" className="button button_primary">Register</Link>
              </Row>
            )}
          </div>
        </div>
        <nav className="main_nav" aria-label="Main">
          <Row justify="around" fill>
            {items.map((item) => (
              <Link key={item.href} href={item.href} aria-current={is_current(item.href) ? "page" : undefined}>
                <Icon name={item.icon} size={18} />{format_text(item.label)}
              </Link>
            ))}
          </Row>
        </nav>
      </header>
      <main id="main_content" className="app_main">{children}</main>
    </>
  );
}
