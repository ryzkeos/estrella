import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/common/icon";
import { IconButton } from "@/components/common/icon_button";
import { Logo } from "@/components/common/logo";
import { APP_NAME } from "@/config/app_config";
import { format_text } from "@/shared/utils/format_text";
import { use_theme } from "@/state/theme_context";

const POINTS: { icon: IconName; text: string }[] = [
  { icon: "counter", text: "Run your counter and call the next customer" },
  { icon: "queue", text: "See every line from front to rear" },
  { icon: "clock", text: "Track waits and service times live" },
];

const PREVIEW = [
  { booth: "Counter 1", number: "D-022", live: true },
  { booth: "Counter 2", number: "I-018", live: true },
  { booth: "Counter 3", number: "Ready", live: false },
];

export function AuthLayout({ children }: { children: ReactNode }) {
  const { theme, toggle } = use_theme();
  return (
    <div className="auth_shell">
      <a href="#main" className="skip_link">Skip to Content</a>
      <aside className="auth_showcase">
        <Link href="/" className="auth_brand" aria-label={`${APP_NAME} home`}>
          <Logo size={44} />
          <span>{APP_NAME}</span>
        </Link>
        <div className="auth_copy">
          <h2>{format_text("Serve every customer in order")}</h2>
          <p className="muted">{format_text("First in line is first served. Open your counter, call the next number, and keep the line moving.")}</p>
        </div>
        <ul className="plain_list auth_points">
          {POINTS.map((point) => (
            <li key={point.text}><span className="auth_point_icon"><Icon name={point.icon} size={18} /></span>{format_text(point.text)}</li>
          ))}
        </ul>
        <div className="auth_preview" aria-hidden="true">
          <div className="auth_preview_head"><span className="board_dot" />{format_text("Queue display")}</div>
          {PREVIEW.map((row) => (
            <div key={row.booth} className={["auth_preview_row", row.live ? "auth_preview_row_live" : ""].join(" ")}>
              <span>{row.booth}</span>
              <strong>{row.number}</strong>
            </div>
          ))}
        </div>
      </aside>
      <main id="main" className="auth_panel">
        <div className="auth_tools"><IconButton icon={theme === "dark" ? "sun" : "moon"} label={theme === "dark" ? "Use Light Theme" : "Use Dark Theme"} onClick={toggle} /></div>
        <div className="auth_form_wrap">{children}</div>
      </main>
    </div>
  );
}
