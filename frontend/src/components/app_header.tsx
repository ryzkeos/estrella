import { Link, NavLink } from 'react-router-dom';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_busy } from '../hooks/use_busy';
import { error_message } from '../lib/api';
import { AccountMenu } from './account_menu';
import { SearchBox } from './search_box';

export function AppHeader() {
  const { user, is_admin, is_ready, logout } = use_auth();
  const { notify } = use_ui();
  const { run, is_busy } = use_busy();

  const handle_logout = () =>
    run(async () => {
      try {
        await logout();
        notify('Logged Out', 'success');
      } catch (error) {
        notify(error_message(error), 'error');
      }
    });

  return (
    <header className="app_header">
      <div className="app_header_inner">
        <Link to="/browse" className="app_title">
          Frost Aisle
        </Link>
        <nav className="header_nav" aria-label="Main">
          <NavLink to="/browse">Browse</NavLink>
          <NavLink to="/watch">Expiry Watch</NavLink>
        </nav>
        <SearchBox />
        <div className="header_actions">
          {user && <AccountMenu user={user} is_admin={is_admin} is_busy={is_busy} on_logout={handle_logout} />}
          {!user && is_ready && (
            <>
              <Link to="/login" className="button button_quiet">
                Log In
              </Link>
              <Link to="/signup" className="button button_primary">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
