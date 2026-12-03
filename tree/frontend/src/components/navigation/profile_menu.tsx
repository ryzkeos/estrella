"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Avatar } from "@/components/common/avatar";
import { Badge } from "@/components/common/badge";
import { Icon, type IconName } from "@/components/common/icon";
import { ROLE_LABEL } from "@/config/constants";
import { format_text } from "@/shared/utils/format_text";
import { full_name } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import styles from "./profile_menu.module.css";

export function ProfileMenu() {
  const { user, logout } = use_auth();
  const router = useRouter();
  const [open, set_open] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function on_pointer(event: MouseEvent) {
      if (root.current && !root.current.contains(event.target as Node)) set_open(false);
    }
    document.addEventListener("mousedown", on_pointer);
    root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => document.removeEventListener("mousedown", on_pointer);
  }, [open]);

  if (!user) return null;

  const links: { href: string; label: string; icon: IconName }[] = [
    { href: "/profile", label: "Profile", icon: "user" },
    { href: "/summaries", label: "Saved Summaries", icon: "bookmark" },
  ];
  if (user.role === "admin") {
    links.push(
      { href: "/admin/tree", label: "Manage Tree", icon: "tree" },
      { href: "/admin/users", label: "Users", icon: "users" },
      { href: "/admin/logs", label: "Activity Log", icon: "history" },
    );
  }

  function on_key(event: KeyboardEvent) {
    if (event.key === "Escape") {
      set_open(false);
      trigger.current?.focus();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const items = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "ArrowDown" ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
    event.preventDefault();
    items[next]?.focus();
  }

  return (
    <div className={styles.root} ref={root} onKeyDown={on_key}>
      <button ref={trigger} type="button" className={styles.trigger} aria-haspopup="menu" aria-expanded={open} onClick={() => set_open((value) => !value)}>
        <Avatar person={user} />
        <span className={styles.name}>{user.first_name}</span>
        <Icon name="chevron_down" size={16} />
        <span className="visually_hidden">{format_text("Open Profile Menu")}</span>
      </button>
      {open ? (
        <div className={styles.menu} role="menu" aria-label="Profile Menu">
          <div className={styles.who}>
            <span className={styles.who_name}>{full_name(user)}</span>
            <span className={styles.who_email}>{user.email}</span>
            <span className={styles.who_role}>
              <Badge tone="accent">{ROLE_LABEL[user.role]}</Badge>
            </span>
          </div>
          {links.map((link) => (
            <Link key={link.href} href={link.href} role="menuitem" className={styles.item} onClick={() => set_open(false)}>
              <Icon name={link.icon} size={18} />
              {format_text(link.label)}
            </Link>
          ))}
          <button
            type="button"
            role="menuitem"
            className={`${styles.item} ${styles.logout}`}
            onClick={async () => {
              set_open(false);
              await logout();
              router.replace("/login");
            }}
          >
            <Icon name="log_out" size={18} />
            {format_text("Log Out")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
