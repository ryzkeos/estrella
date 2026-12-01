import { use_theme } from '../context/theme_context';
import { Link } from '../lib/router';
import { IconButton } from './button';
import { Logo } from './logo';
import { ProfileMenu } from './profile_menu';

export function ThemeToggle() {
  const { theme, toggle } = use_theme();
  return <IconButton icon={theme === 'dark' ? 'sun' : 'moon'} label={theme === 'dark' ? 'Switch To Light Theme' : 'Switch To Dark Theme'} onClick={toggle} />;
}

export function AppHeader() {
  return (
    <header className="app_header">
      <Link to="/" className="brand_link" aria-label="Frostline Deck Home">
        <Logo />
      </Link>
      <div className="header_tools">
        <ThemeToggle />
        <ProfileMenu />
      </div>
    </header>
  );
}
