"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/common/avatar";
import { Icon } from "@/components/common/icon";
import { use_auth } from "@/state/auth_context";
import { format_text } from "@/shared/utils/format_text";

export function ProfileMenu() {
  const { user, logout } = use_auth();
  const [open, set_open] = useState(false);
  const root_ref = useRef<HTMLDivElement>(null);
  const trigger_ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    root_ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const on_down = (event: MouseEvent) => { if (!root_ref.current?.contains(event.target as Node)) set_open(false); };
    document.addEventListener("mousedown", on_down);
    return () => document.removeEventListener("mousedown", on_down);
  }, [open]);

  if (!user) return null;

  const on_key = (event: React.KeyboardEvent) => {
    const items = [...(root_ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") { set_open(false); trigger_ref.current?.focus(); }
    else if (event.key === "ArrowDown") { event.preventDefault(); items[(index + 1) % items.length]?.focus(); }
    else if (event.key === "ArrowUp") { event.preventDefault(); items[(index - 1 + items.length) % items.length]?.focus(); }
    else if (event.key === "Home") { event.preventDefault(); items[0]?.focus(); }
    else if (event.key === "End") { event.preventDefault(); items[items.length - 1]?.focus(); }
  };

  return (
    <div className="profile_menu" ref={root_ref} onKeyDown={on_key}>
      <button ref={trigger_ref} type="button" className="profile_trigger" aria-haspopup="menu" aria-expanded={open} aria-label={`${user.full_name} Menu`} onClick={() => set_open((v) => !v)}>
        <Avatar name={user.full_name} version={user.avatar_version} />
        <span className="profile_name">{user.full_name}</span>
        <Icon name="chevron_down" size={16} />
      </button>
      {open && (
        <div className="menu" role="menu">
          <p className="menu_meta">{format_text(user.role)}</p>
          <Link href="/" role="menuitem" className="menu_item" onClick={() => set_open(false)}><Icon name="grid" size={18} />Home</Link>
          <Link href="/profile" role="menuitem" className="menu_item" onClick={() => set_open(false)}><Icon name="user" size={18} />Profile</Link>
          <button type="button" role="menuitem" className="menu_item" onClick={() => { set_open(false); logout(); }}><Icon name="log_out" size={18} />Log Out</button>
        </div>
      )}
    </div>
  );
}
