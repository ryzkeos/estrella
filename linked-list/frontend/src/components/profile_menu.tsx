import { useEffect, useId, useRef, useState } from 'react';
import { use_auth } from '../context/auth_context';
import { initial_of, role_label } from '../lib/format';
import { Link } from '../lib/router';
import { Icon } from './icons';

export function ProfileMenu() {
  const { user, logout } = use_auth();
  const [open, set_open] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu_id = useId();

  useEffect(() => {
    if (!open) return;
    const on_down = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) set_open(false);
    };
    const on_key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        set_open(false);
        trigger.current?.focus();
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const items = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
        if (items.length === 0) return;
        event.preventDefault();
        const index = items.indexOf(document.activeElement as HTMLElement);
        const step = event.key === 'ArrowDown' ? 1 : -1;
        items[(index + step + items.length) % items.length]!.focus();
      }
    };
    document.addEventListener('mousedown', on_down);
    document.addEventListener('keydown', on_key);
    root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('mousedown', on_down);
      document.removeEventListener('keydown', on_key);
    };
  }, [open]);

  if (!user) return null;

  return (
    <div className="profile_menu" ref={root}>
      <button ref={trigger} type="button" className="profile_trigger" aria-label={`${user.name}, account menu`} aria-haspopup="menu" aria-expanded={open} aria-controls={menu_id} onClick={() => set_open((value) => !value)}>
        <span className="avatar" aria-hidden="true">
          {initial_of(user.name)}
        </span>
        <span className="profile_name">{user.name}</span>
        <Icon name="chevron_down" size={16} className={open ? 'chevron_open' : undefined} />
      </button>
      {open ? (
        <div id={menu_id} className="menu" role="menu">
          <div className="menu_head" role="presentation">
            <strong className="menu_name">{user.name}</strong>
            <span className="menu_role">{role_label(user.role)}</span>
          </div>
          <Link to="/" role="menuitem" className="menu_item" onClick={() => set_open(false)}>
            <Icon name="home" size={18} />
            <span>Home</span>
          </Link>
          <button
            type="button"
            role="menuitem"
            className="menu_item"
            onClick={() => {
              set_open(false);
              void logout();
            }}
          >
            <Icon name="logout" size={18} />
            <span>Log Out</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
