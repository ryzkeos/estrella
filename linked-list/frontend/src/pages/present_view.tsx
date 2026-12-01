import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/button';
import { Icon } from '../components/icons';
import { SlideStage } from '../components/slide_stage';
import { StatePanel } from '../components/state_panel';
import { use_workspace } from '../context/workspace_context';
import { address } from '../lib/format';
import { use_router } from '../lib/router';
import type { DeckPayload } from '../lib/types';

function Player({ payload, exit_to }: { payload: DeckPayload; exit_to: string }) {
  const { navigate } = use_router();
  const { slides, deck } = payload;
  const nodes = useMemo(() => new Map(slides.map((slide) => [slide.id, slide])), [slides]);
  const [current_id, set_current_id] = useState<number | null>(deck.head_id);
  const [visited, set_visited] = useState<number[]>([]);
  const [full, set_full] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  const current = current_id === null ? null : (nodes.get(current_id) ?? null);
  const next = current && current.next_id !== null ? (nodes.get(current.next_id) ?? null) : null;

  const go_next = useCallback(() => {
    if (!current || !next) return;
    set_visited((stack) => [...stack, current.id]);
    set_current_id(next.id);
  }, [current, next]);

  const go_back = useCallback(() => {
    if (visited.length === 0) return;
    set_current_id(visited[visited.length - 1]!);
    set_visited(visited.slice(0, -1));
  }, [visited]);

  const restart = useCallback(() => {
    set_visited([]);
    set_current_id(deck.head_id);
  }, [deck.head_id]);

  const leave = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    navigate(exit_to);
  }, [navigate, exit_to]);

  const toggle_full = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.current?.requestFullscreen();
    } catch {}
  }, []);

  useEffect(() => {
    root.current?.focus();
    const on_change = () => set_full(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', on_change);
    return () => document.removeEventListener('fullscreenchange', on_change);
  }, []);

  useEffect(() => {
    const on_key = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (event.key === 'ArrowRight' || event.key === 'PageDown' || (event.key === ' ' && target?.tagName !== 'BUTTON')) {
        event.preventDefault();
        go_next();
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        go_back();
      } else if (event.key === 'Home') {
        event.preventDefault();
        restart();
      } else if (event.key === 'Escape' && !document.fullscreenElement) {
        leave();
      }
    };
    window.addEventListener('keydown', on_key);
    return () => window.removeEventListener('keydown', on_key);
  }, [go_next, go_back, restart, leave]);

  if (!current) {
    return (
      <div className="present" ref={root} tabIndex={-1}>
        <StatePanel kind="error" title="This Slide Is Gone" message="The list changed while presenting. Restart from the head." action={<Button variant="primary" onClick={restart}>Restart</Button>} />
      </div>
    );
  }

  const position = visited.length + 1;
  return (
    <div className="present" ref={root} tabIndex={-1} role="region" aria-label={`Presenting ${deck.title}`}>
      <header className="present_bar">
        <div className="present_title">
          <Icon name="snowflake" size={18} />
          <span>{deck.title}</span>
        </div>
        <p className="present_count" aria-live="polite">
          Slide {position} Of {slides.length}
        </p>
        <div className="present_tools">
          <Button icon={full ? 'fullscreen_exit' : 'fullscreen'} onClick={() => void toggle_full()}>
            {full ? 'Exit Full Screen' : 'Full Screen'}
          </Button>
          <Button icon="close" onClick={leave}>
            Exit
          </Button>
        </div>
      </header>

      <div className="present_stage" key={current.id}>
        <SlideStage slide={current} />
      </div>

      <footer className="present_foot">
        <div className="pointer_chip" aria-live="polite">
          <span>
            current <strong>{address(current.id)}</strong>
          </span>
          <Icon name="arrow_right" size={16} />
          <span>
            next <strong>{address(current.next_id)}</strong>
          </span>
        </div>
        <div className="present_controls action_bar">
          <Button icon="chevron_left" onClick={go_back} disabled={visited.length === 0} title={visited.length === 0 ? 'You Are At The Head' : 'Back Uses The Visited Stack'}>
            Back
          </Button>
          <Button icon="restart" onClick={restart} disabled={current.id === deck.head_id && visited.length === 0}>
            Restart
          </Button>
          <Button variant="primary" icon="chevron_right" onClick={go_next} disabled={!next} title={!next ? 'The Next Pointer Is NULL' : undefined}>
            {next ? 'Next' : 'End'}
          </Button>
        </div>
        <p className="present_help">Each node only knows its next slide, so Back replays the slides you already visited. Arrow keys move, Home restarts, Escape exits.</p>
      </footer>
    </div>
  );
}

export function PresentView() {
  const { deck, reload_deck, deck_id } = use_workspace();
  const exit_to = deck_id === null ? '/' : `/decks/${deck_id}`;
  if (deck.status === 'loading') {
    return (
      <div className="present" role="status" aria-label="Loading Presentation">
        <div className="present_loading">
          <span className="spinner spinner_large" aria-hidden="true" />
          <p>Loading Slides...</p>
        </div>
      </div>
    );
  }
  if (deck.status === 'error') {
    return (
      <section className="panel">
        <StatePanel kind="error" title="Could Not Load This Presentation" message={deck.message} action={<Button variant="primary" onClick={() => void reload_deck()}>Try Again</Button>} />
      </section>
    );
  }
  if (deck.data.slides.length === 0) {
    return (
      <section className="panel">
        <StatePanel kind="empty" title="Nothing To Present" message="Head points to NULL. Add at least one slide in the editor first." />
      </section>
    );
  }
  return <Player key={deck.data.deck.id} payload={deck.data} exit_to={exit_to} />;
}
