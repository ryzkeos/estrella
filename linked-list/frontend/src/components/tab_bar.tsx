import { Link, use_router } from '../lib/router';
import { Icon, type IconName } from './icons';

interface Tab {
  label: string;
  icon: IconName;
  to: string | null;
}

export function TabBar({ deck_id }: { deck_id: number | null }) {
  const { path } = use_router();
  const tabs: Tab[] = [
    { label: 'Editor', icon: 'list', to: deck_id === null ? null : `/decks/${deck_id}` },
    { label: 'Memory', icon: 'memory', to: deck_id === null ? null : `/decks/${deck_id}/memory` },
    { label: 'Present', icon: 'play', to: deck_id === null ? null : `/decks/${deck_id}/present` },
    { label: 'Guide', icon: 'book', to: '/guide' },
  ];
  return (
    <nav className="tab_bar" aria-label="Sections">
      {tabs.map((tab) =>
        tab.to === null ? (
          <span key={tab.label} className="tab is_disabled" aria-disabled="true" title={`${tab.label} (Select A Presentation First)`}>
            <Icon name={tab.icon} size={18} />
            <span className="tab_label">{tab.label}</span>
          </span>
        ) : (
          <Link key={tab.label} to={tab.to} title={tab.label} className={`tab${path === tab.to ? ' is_active' : ''}`} active_class="">
            <Icon name={tab.icon} size={18} />
            <span className="tab_label">{tab.label}</span>
          </Link>
        ),
      )}
    </nav>
  );
}
