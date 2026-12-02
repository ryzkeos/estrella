import Link from "next/link";
import { useRouter } from "next/router";
import { Icon, type IconName } from "@/components/common/icon";
import { format_text } from "@/shared/utils/format_text";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
}

export function SectionNav({ items, label }: { items: NavItem[]; label: string }) {
  const router = useRouter();
  return (
    <nav className="section_nav" aria-label={label}>
      {items.map((item) => {
        const active = router.pathname === item.href || router.asPath.startsWith(`${item.href}/`) || router.asPath === item.href;
        return (
          <Link key={item.href} href={item.href} className={["section_nav_item", active ? "section_nav_active" : ""].join(" ")} aria-current={active ? "page" : undefined}>
            <Icon name={item.icon} size={18} />
            <span>{format_text(item.label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
