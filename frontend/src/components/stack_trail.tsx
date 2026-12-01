import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { use_stack, type StackLevel } from '../context/stack_context';
import { ArrowLeftIcon, ArrowRightIcon, ChevronRightIcon } from './icons';

export type { StackLevel };

export function StackTrail({ levels }: { levels: StackLevel[] }) {
  const { visit } = use_stack();
  const { pathname } = useLocation();
  const levels_key = levels.map((level) => `${level.label}|${level.to ?? ''}`).join('>');

  useLayoutEffect(() => {
    visit(levels, pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levels_key, pathname, visit]);

  return null;
}

export function StackBar() {
  const { entries, back_entry, forward_entry, is_active } = use_stack();
  const scroller_ref = useRef<HTMLDivElement>(null);
  const levels_key = entries.map((entry) => entry.label).join('|');

  useEffect(() => {
    const scroller = scroller_ref.current;
    if (!scroller) return;
    const show_current = () => {
      scroller.scrollLeft = scroller.scrollWidth;
    };
    show_current();
    const observer = new ResizeObserver(show_current);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [levels_key, is_active]);

  if (!is_active || entries.length === 0) return null;

  return (
    <nav className="stack_bar" aria-label="Browsing path">
      <div className="stack_row">
      <div ref={scroller_ref} className="stack_scroller">
        <ol className="stack_list">
          {entries.map((level, index) => {
            const is_last = index === entries.length - 1;
            return (
              <li key={`${level.label}-${index}`} className="stack_item">
                {level.to && !is_last ? (
                  <Link to={level.to} className="stack_chip" title={level.label}>
                    {level.label}
                  </Link>
                ) : (
                  <span className="stack_chip stack_chip_current" title={level.label} aria-current="page">
                    {level.label}
                  </span>
                )}
                {!is_last && <ChevronRightIcon className="icon stack_separator" />}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="stack_nav">
        {back_entry ? (
          <Link to={back_entry.to} className="stack_nav_button" title={`Back to ${back_entry.label}`}>
            <ArrowLeftIcon className="icon" />
            Back
          </Link>
        ) : (
          <span className="stack_nav_button" aria-disabled="true">
            <ArrowLeftIcon className="icon" />
            Back
          </span>
        )}
        <span className="stack_nav_divider" aria-hidden="true" />
        {forward_entry ? (
          <Link to={forward_entry.to} className="stack_nav_button" title={`Forward to ${forward_entry.label}`}>
            Forward
            <ArrowRightIcon className="icon" />
          </Link>
        ) : (
          <span className="stack_nav_button" aria-disabled="true">
            Forward
            <ArrowRightIcon className="icon" />
          </span>
        )}
      </div>
      </div>
    </nav>
  );
}
