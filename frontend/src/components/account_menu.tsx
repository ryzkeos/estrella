import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from './avatar';
import type { AppUser } from '../lib/types';
import { ChevronDownIcon, HomeIcon, LogoutIcon, UserIcon, UsersIcon } from './icons';

interface AccountMenuProps {
  user: AppUser;
  is_admin: boolean;
  is_busy: boolean;
  on_logout: () => void;
}

export function AccountMenu({ user, is_admin, is_busy, on_logout }: AccountMenuProps) {
  const [is_open, set_is_open] = useState(false);
  const root_ref = useRef<HTMLDivElement>(null);
  const button_ref = useRef<HTMLButtonElement>(null);
  const menu_id = useId();

  useEffect(() => {
    if (!is_open) return;
    const handle_pointer = (event: PointerEvent) => {
      if (!root_ref.current?.contains(event.target as Node)) set_is_open(false);
    };
    const handle_key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        set_is_open(false);
        button_ref.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handle_pointer);
    document.addEventListener('keydown', handle_key);
    root_ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', handle_pointer);
      document.removeEventListener('keydown', handle_key);
    };
  }, [is_open]);

  const move_focus = (step: number) => {
    const items = Array.from(root_ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? []);
    const index = items.findIndex((item) => item === document.activeElement);
    items[(index + step + items.length) % items.length]?.focus();
  };

  return (
    <div className="account_menu" ref={root_ref}>
      <button
        ref={button_ref}
        type="button"
        className="account_button"
        aria-haspopup="menu"
        aria-expanded={is_open}
        aria-controls={menu_id}
        onClick={() => set_is_open((open) => !open)}
      >
        <Avatar name={user.name || user.email} url={user.avatar_url} size="sm" />
        <span className="account_email" title={user.name || user.email}>
          {user.name || user.email}
        </span>
        <ChevronDownIcon />
      </button>
      {is_open && (
        <div
          id={menu_id}
          className="account_panel"
          role="menu"
          aria-label="Account"
          onClick={() => set_is_open(false)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              move_focus(1);
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              move_focus(-1);
            }
          }}
        >
          <div className="account_summary">
            <Avatar name={user.name || user.email} url={user.avatar_url} size="md" />
            <span className="account_summary_text">
              <span className="account_summary_email" title={user.name || user.email}>
                {user.name || user.email}
              </span>
              <span className="account_summary_sub" title={user.email}>
                {user.email}
              </span>
            </span>
            <span className="badge">{is_admin ? 'Admin' : 'User'}</span>
          </div>
          <Link to="/browse" role="menuitem" className="menu_item">
            <HomeIcon />
            Home
          </Link>
          <Link to="/profile" role="menuitem" className="menu_item">
            <UserIcon />
            Profile
          </Link>
          {is_admin && (
            <>
              <Link to="/users" role="menuitem" className="menu_item">
                <UsersIcon />
                Manage Users
              </Link>
            </>
          )}
          <button type="button" role="menuitem" className="menu_item" onClick={on_logout} disabled={is_busy}>
            <LogoutIcon />
            {is_busy ? 'Logging Out…' : 'Log Out'}
          </button>
        </div>
      )}
    </div>
  );
}
