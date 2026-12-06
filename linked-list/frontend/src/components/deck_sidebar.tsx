import { use_auth } from '../context/auth_context';
import { use_workspace } from '../context/workspace_context';
import { plural } from '../lib/format';
import { Link } from '../lib/router';
import { Button } from './button';
import { Icon } from './icons';
import { Skeleton } from './state_panel';

export function DeckSidebar({ onCreate }: { onCreate: () => void }) {
  const { decks, deck_id, last_deck_id, reload_decks } = use_workspace();
  const { is_admin } = use_auth();
  const selected = deck_id ?? last_deck_id;

  return (
    <aside className="sidebar" aria-label="Presentations">
      {is_admin ? (
        <Button variant="primary" icon="plus" onClick={onCreate} className="sidebar_create">
          New Presentation
        </Button>
      ) : null}
      {decks.status === 'loading' ? (
        <div className="sidebar_list" role="status" aria-label="Loading Presentations">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} height="3.4rem" />
          ))}
        </div>
      ) : decks.status === 'error' ? (
        <div className="sidebar_note" role="alert">
          <p>{decks.message}</p>
          <Button onClick={() => void reload_decks()}>Retry</Button>
        </div>
      ) : decks.data.length === 0 ? (
        <p className="sidebar_note">No Presentations Yet</p>
      ) : (
        <nav className="sidebar_list" aria-label="Presentation List">
          {decks.data.map((deck) => (
            <Link key={deck.id} to={`/decks/${deck.id}`} exact={false} className={`deck_link${selected === deck.id ? ' is_selected' : ''}`} active_class="">
              <span className="deck_marker" aria-hidden="true">
                {selected === deck.id ? <Icon name="star" size={16} /> : null}
              </span>
              <span className="deck_text">
                <span className="deck_title">{deck.title}</span>
                <span className="deck_meta">
                  {plural(deck.length, 'Slide')}
                  {deck.category ? ` \u00b7 ${deck.category}` : ''}
                </span>
              </span>
            </Link>
          ))}
        </nav>
      )}
    </aside>
  );
}
