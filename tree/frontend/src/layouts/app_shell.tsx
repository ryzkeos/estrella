"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/common/button";
import { Row } from "@/components/common/row";
import { SkeletonList } from "@/components/common/skeleton";
import { Logo } from "@/components/navigation/logo";
import { ProfileMenu } from "@/components/navigation/profile_menu";
import { SectionNav } from "@/components/navigation/section_nav";
import { ThemeToggle } from "@/components/navigation/theme_toggle";
import { use_auth } from "@/state/auth_context";
import styles from "./app_shell.module.css";

export function AppShell({ children }: { children: ReactNode }) {
  const { user, ready } = use_auth();
  const router = useRouter();

  if (!ready) {
    return (
      <div className={styles.boot}>
        <div className={styles.boot_inner}>
          <SkeletonList rows={4} label="Loading" />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      <a href="#main_content" className="skip_link">
        Skip To Content
      </a>
      <header className={styles.header}>
        <div className={styles.bar}>
          <Logo />
          <div className={styles.tools}>
            <ThemeToggle />
            {user ? (
              <ProfileMenu />
            ) : (
              <Row>
                <Button onClick={() => router.push("/login")}>Log In</Button>
                <Button variant="primary" onClick={() => router.push("/signup")}>Sign Up</Button>
              </Row>
            )}
          </div>
        </div>
        <div className={styles.nav_row}>
          <SectionNav />
        </div>
      </header>
      <div className={styles.scroll}>
        <main id="main_content" className={styles.main}>
          {children}
        </main>
      </div>
    </div>
  );
}
