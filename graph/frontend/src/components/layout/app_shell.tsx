import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Heart, LayoutDashboard, LogOut, Moon, Sun, User as UserIcon, ChevronDown } from 'lucide-react';
import { use_auth } from '../../context/auth_context';
import { use_theme } from '../../context/theme_context';
import { initials } from '../../lib/format';
import { Logo } from './logo';

export function ThemeToggle() {
  const { theme, toggle } = use_theme();
  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}>
      {theme === 'dark' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
    </button>
  );
}

export function Avatar({ name, url, large }: { name: string; url?: string | null; large?: boolean }) {
  return (
    <span className={`avatar ${large ? 'avatar-lg' : ''}`} aria-hidden="true">
      {url ? <img src={url} alt="" /> : initials(name)}
    </span>
  );
}

function AccountMenu() {
  const { user, logout } = use_auth();
  const navigate = useNavigate();
  const [open, set_open] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => set_open(false), [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !root.current?.contains(event.target as Node) && set_open(false);
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && set_open(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (!user) {
    return (
      <div className="header-auth">
        <Link to="/login" className="btn btn-ghost btn-sm">
          Sign In
        </Link>
        <Link to="/register" className="btn btn-primary btn-sm">
          Create Account
        </Link>
      </div>
    );
  }

  return (
    <div className="account-menu" ref={root}>
      <button type="button" className="account-trigger" aria-haspopup="menu" aria-expanded={open} onClick={() => set_open(value => !value)}>
        <Avatar name={user.name} url={user.avatarUrl} />
        <span className="account-name">{user.name}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="account-dropdown" role="menu">
          {user.role === 'admin' && (
            <Link to="/admin" role="menuitem">
              <LayoutDashboard size={16} aria-hidden="true" />
              Admin
            </Link>
          )}
          <Link to="/favorites" role="menuitem">
            <Heart size={16} aria-hidden="true" />
            Saved Stores
          </Link>
          <Link to="/profile" role="menuitem">
            <UserIcon size={16} aria-hidden="true" />
            Profile
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
          >
            <LogOut size={16} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}

export function AppShell() {
  const { user } = use_auth();
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to Content
      </a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand" aria-label="Cold Route Home">
            <Logo />
            <span className="brand-name">Cold Route</span>
          </Link>
          <nav className="site-nav" aria-label="Main">
            <NavLink to="/" end>
              Find Stores
            </NavLink>
            {user && <NavLink to="/favorites">Saved</NavLink>}
            {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
          </nav>
          <div className="header-actions">
            <ThemeToggle />
            <AccountMenu />
          </div>
        </div>
      </header>
      <main id="main" className="site-main">
        <Outlet />
      </main>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-inner">
        <p>Cold Route finds frozen food stores by the real road distance, not the straight line.</p>
        <p>Map data from OpenStreetMap contributors.</p>
      </div>
    </footer>
  );
}
