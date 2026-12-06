import { useRef, type KeyboardEvent } from 'react';
import { address } from '../lib/format';
import { layout_options } from '../lib/slide_form';
import type { Slide } from '../lib/types';
import { Icon } from './icons';

interface NodeChainProps {
  slides: Slide[];
  selected_id: number | null;
  flash_id: number | null;
  onSelect: (id: number) => void;
}

export function NodeChain({ slides, selected_id, flash_id, onSelect }: NodeChainProps) {
  const root = useRef<HTMLDivElement>(null);

  const on_key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') return;
    const nodes = Array.from(root.current?.querySelectorAll<HTMLElement>('button.node') ?? []);
    const index = nodes.indexOf(document.activeElement as HTMLElement);
    if (index === -1) return;
    event.preventDefault();
    const target =
      event.key === 'Home' ? 0 : event.key === 'End' ? nodes.length - 1 : Math.min(nodes.length - 1, Math.max(0, index + (event.key === 'ArrowRight' ? 1 : -1)));
    nodes[target]?.focus();
  };

  return (
    <div className="chain" ref={root} role="list" aria-label="Linked Slides" onKeyDown={on_key}>
      {slides.map((slide, index) => (
        <div key={slide.id} className="chain_item" role="listitem">
          <button
            type="button"
            className={`node accent_${slide.accent}${selected_id === slide.id ? ' is_selected' : ''}${flash_id === slide.id ? ' is_flash' : ''}`}
            aria-pressed={selected_id === slide.id}
            onClick={() => onSelect(slide.id)}
            aria-label={`${slide.title}, address ${address(slide.id)}, position ${index + 1} of ${slides.length}${slide.next_id === null ? ', last slide' : `, next ${address(slide.next_id)}`}`}
          >
            <span className="node_top">
              <span className="node_address">{address(slide.id)}</span>
              {index === 0 ? (
                <span className="node_badge">
                  <Icon name="star" size={12} />
                  Head
                </span>
              ) : (
                <span className="node_position">Slide {index + 1}</span>
              )}
            </span>
            <span className="node_title" title={slide.title}>
              {slide.title}
            </span>
            <span className="node_kind">
              <span className="node_dot" aria-hidden="true" />
              {layout_options.find((option) => option.value === slide.layout)?.label ?? slide.layout}
            </span>
            <span className="node_next">
              {slide.next_id === null ? (
                <span>Last Slide</span>
              ) : (
                <>
                  <span>Next</span>
                  <span className="node_arrow" aria-hidden="true">
                    <Icon name="arrow_right" size={14} />
                  </span>
                  <strong>{address(slide.next_id)}</strong>
                </>
              )}
            </span>
          </button>
          {index < slides.length - 1 ? (
            <span className="chain_link" aria-hidden="true">
              <Icon name="arrow_right" size={22} />
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
