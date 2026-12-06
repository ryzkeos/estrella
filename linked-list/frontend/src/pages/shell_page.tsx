import { useEffect, useState } from 'react';
import { AppHeader } from '../components/app_header';
import { Button } from '../components/button';
import { DeckDialog } from '../components/deck_dialog';
import { DeckSidebar } from '../components/deck_sidebar';
import { StatePanel } from '../components/state_panel';
import { TabBar } from '../components/tab_bar';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_workspace } from '../context/workspace_context';
import { match_deck_route, use_router } from '../lib/router';
import { EditorView } from './editor_view';
import { GuideView } from './guide_view';
import { MemoryView } from './memory_view';
import { PresentView } from './present_view';

function Home({ onCreate }: { onCreate: () => void }) {
  const { decks, reload_decks } = use_workspace();
  const { navigate } = use_router();
  const { is_admin } = use_auth();

  useEffect(() => {
    if (decks.status === 'ready' && decks.data.length > 0) navigate(`/decks/${decks.data[0]!.id}`, true);
  }, [decks, navigate]);

  if (decks.status === 'error') {
    return (
      <section className="panel">
        <StatePanel kind="error" title="Could Not Load Presentations" message={decks.message} action={<Button variant="primary" onClick={() => void reload_decks()}>Try Again</Button>} />
      </section>
    );
  }
  if (decks.status === 'ready' && decks.data.length === 0) {
    return (
      <section className="panel">
        <StatePanel
          kind="empty"
          title="No Presentations Yet"
          message={is_admin ? 'Create a presentation to get started.' : 'There are no presentations to show yet.'}
          action={is_admin ? <Button variant="primary" icon="plus" onClick={onCreate}>New Presentation</Button> : undefined}
        />
      </section>
    );
  }
  return (
    <section className="panel" aria-busy="true">
      <p className="panel_note">Loading Presentations...</p>
    </section>
  );
}

export function ShellPage() {
  const { path, navigate } = use_router();
  const { view } = match_deck_route(path);
  const { deck, deck_id, last_deck_id, apply_deck, reload_decks } = use_workspace();
  const { notify } = use_ui();
  const { is_admin } = use_auth();
  const [creating, set_creating] = useState(false);

  useEffect(() => {
    const name = deck.status === 'ready' && deck_id !== null ? deck.data.deck.title : view === 'guide' ? 'Guide' : null;
    document.title = name ? `${name} | Frostline Deck` : 'Frostline Deck';
  }, [deck, deck_id, view]);

  let content;
  if (view === 'editor') content = <EditorView />;
  else if (view === 'memory') content = <MemoryView />;
  else if (view === 'present') content = <PresentView />;
  else if (view === 'guide') content = <GuideView />;
  else if (path === '/' || path === '/login') content = <Home onCreate={() => set_creating(true)} />;
  else
    content = (
      <section className="panel">
        <StatePanel kind="empty" title="Page Not Found" message="The page you requested does not exist." action={<Button variant="primary" onClick={() => navigate('/')}>Go Home</Button>} />
      </section>
    );

  return (
    <div className="shell">
      <a className="skip_link" href="#main">
        Skip To Content
      </a>
      <AppHeader />
      <TabBar deck_id={deck_id ?? last_deck_id} />
      <div className="shell_body">
        <DeckSidebar onCreate={() => set_creating(true)} />
        <main id="main" className="content" tabIndex={-1}>
          {content}
        </main>
      </div>
      {is_admin && creating ? (
        <DeckDialog
          onClose={() => set_creating(false)}
          onSaved={(payload) => {
            set_creating(false);
            apply_deck(payload);
            void reload_decks();
            notify('success', 'Presentation Created');
            navigate(`/decks/${payload.deck.id}`);
          }}
        />
      ) : null}
    </div>
  );
}
