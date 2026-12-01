import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, error_message } from '../lib/api';
import { match_deck_route, use_router } from '../lib/router';
import type { DeckPayload, DeckSummary } from '../lib/types';

type Remote<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T };

interface WorkspaceValue {
  decks: Remote<DeckSummary[]>;
  deck: Remote<DeckPayload>;
  deck_id: number | null;
  last_deck_id: number | null;
  reload_decks: () => Promise<void>;
  reload_deck: () => Promise<void>;
  apply_deck: (payload: DeckPayload) => void;
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { path } = use_router();
  const { deck_id } = match_deck_route(path);
  const [decks, set_decks] = useState<Remote<DeckSummary[]>>({ status: 'loading' });
  const [deck, set_deck] = useState<Remote<DeckPayload>>({ status: 'loading' });
  const [last_deck_id, set_last_deck_id] = useState<number | null>(null);
  const request = useRef(0);

  const reload_decks = useCallback(async () => {
    try {
      const result = await api.decks();
      set_decks({ status: 'ready', data: result.decks });
    } catch (error) {
      set_decks({ status: 'error', message: error_message(error) });
    }
  }, []);

  const load_deck = useCallback(async (id: number) => {
    const ticket = ++request.current;
    try {
      const payload = await api.deck(id);
      if (ticket === request.current) set_deck({ status: 'ready', data: payload });
    } catch (error) {
      if (ticket === request.current) set_deck({ status: 'error', message: error_message(error) });
    }
  }, []);

  useEffect(() => {
    void reload_decks();
  }, [reload_decks]);

  useEffect(() => {
    if (deck_id === null) return;
    set_last_deck_id(deck_id);
    set_deck({ status: 'loading' });
    void load_deck(deck_id);
  }, [deck_id, load_deck]);

  const reload_deck = useCallback(async () => {
    if (deck_id === null) return;
    set_deck({ status: 'loading' });
    await load_deck(deck_id);
  }, [deck_id, load_deck]);

  const apply_deck = useCallback(
    (payload: DeckPayload) => {
      request.current += 1;
      set_deck({ status: 'ready', data: payload });
      void reload_decks();
    },
    [reload_decks],
  );

  const value = useMemo(
    () => ({ decks, deck, deck_id, last_deck_id, reload_decks, reload_deck, apply_deck }),
    [decks, deck, deck_id, last_deck_id, reload_decks, reload_deck, apply_deck],
  );
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function use_workspace(): WorkspaceValue {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('use_workspace needs a WorkspaceProvider');
  return value;
}
