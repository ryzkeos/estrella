import { NavLink, Outlet } from 'react-router-dom';
import { Layers, LayoutDashboard, MapPinned, MessageSquare, Store, Users } from 'lucide-react';

const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/stores', label: 'Stores', icon: Store, end: false },
  { to: '/admin/categories', label: 'Categories', icon: Layers, end: false },
  { to: '/admin/users', label: 'Users', icon: Users, end: false },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare, end: false },
  { to: '/admin/map-data', label: 'Map Data', icon: MapPinned, end: false },
];

export function AdminShell() {
  return (
    <div className="admin-shell container">
      <nav className="admin-nav" aria-label="Admin Sections">
        {LINKS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="admin-content">
        <Outlet />
      </div>
    </div>
  );
}
