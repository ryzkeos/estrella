import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/navigation/theme_toggle";
import { LoginVisual } from "./login_visual";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="login_layout">
      <LoginVisual />
      <main className="login_panel">
        <div className="auth_theme"><ThemeToggle /></div>
        {children}
      </main>
    </div>
  );
}
