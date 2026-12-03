import type { ReactNode } from "react";
import { Logo } from "@/components/navigation/logo";
import { ThemeToggle } from "@/components/navigation/theme_toggle";
import { format_text } from "@/shared/utils/format_text";
import { TreePreview } from "./tree_preview";
import styles from "./auth_card.module.css";

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className={styles.page}>
      <aside className={styles.brand}>
        <div className={styles.brand_top}>
          <Logo />
        </div>
        <div className={styles.brand_copy}>
          <h2 className={styles.headline}>{format_text("Every Pack Has Its Path")}</h2>
          <p className={styles.lede}>{format_text("Seven levels from category to pack.")}</p>
        </div>
        <div className={styles.preview}>
          <TreePreview />
        </div>
      </aside>
      <section className={styles.panel} aria-labelledby="auth_title">
        <div className={styles.top}>
          <Logo />
        </div>
        <div className={styles.corner}>
          <ThemeToggle />
        </div>
        <div className={styles.card}>
          <div className={styles.titles}>
            <h1 id="auth_title" className={styles.title}>
              {format_text(title)}
            </h1>
            <p className={styles.subtitle}>{format_text(subtitle)}</p>
          </div>
          <div className={styles.form_area}>{children}</div>
          <div className={styles.footer}>{footer}</div>
        </div>
      </section>
    </div>
  );
}
