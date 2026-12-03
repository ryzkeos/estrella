"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/common/icon";
import { Row } from "@/components/common/row";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { use_auth } from "@/state/auth_context";
import styles from "./section_nav.module.css";

export function SectionNav() {
  const pathname = usePathname();
  const { user } = use_auth();
  const items: { href: string; label: string; icon: IconName }[] = [{ href: "/", label: "Explore", icon: "tree" }];
  if (user) items.push({ href: "/summaries", label: "Summaries", icon: "bookmark" });
  if (user?.role === "admin") items.push({ href: "/admin", label: "Admin", icon: "shield" });
  if (items.length < 2) return null;
  return (
    <nav aria-label="Main">
      <Row>
        {items.map((item) => {
          const current = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} className={cx(styles.link, current && styles.current)} aria-current={current ? "page" : undefined}>
              <Icon name={item.icon} size={18} />
              <span className={styles.text}>{format_text(item.label)}</span>
            </Link>
          );
        })}
      </Row>
    </nav>
  );
}
