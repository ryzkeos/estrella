import { useEffect, useId, useRef, type ReactNode } from 'react';
import { IconButton } from './button';

const focusable = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'small' | 'medium';
}

export function Modal({ title, onClose, children, footer, size = 'medium' }: ModalProps) {
  const title_id = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    document.body.classList.add('is_locked');
    const node = dialog.current;
    const first = node?.querySelector<HTMLElement>('[data-autofocus]') ?? node?.querySelector<HTMLElement>(focusable);
    (first ?? node)?.focus();

    const on_key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close.current();
        return;
      }
      if (event.key !== 'Tab' || !node) return;
      const items = Array.from(node.querySelectorAll<HTMLElement>(focusable)).filter((item) => item.offsetParent !== null);
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const start = items[0]!;
      const end = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === start) {
        event.preventDefault();
        end.focus();
      } else if (!event.shiftKey && document.activeElement === end) {
        event.preventDefault();
        start.focus();
      }
    };
    document.addEventListener('keydown', on_key, true);
    return () => {
      document.removeEventListener('keydown', on_key, true);
      document.body.classList.remove('is_locked');
      previous?.focus?.();
    };
  }, []);

  return (
    <div className="modal_backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div ref={dialog} className={`modal modal_${size}`} role="dialog" aria-modal="true" aria-labelledby={title_id} tabIndex={-1}>
        <div className="modal_head">
          <h2 id={title_id} className="modal_title">
            {title}
          </h2>
          <IconButton icon="close" label="Close" onClick={onClose} />
        </div>
        <div className="modal_body">{children}</div>
        {footer ? <div className="modal_foot">{footer}</div> : null}
      </div>
    </div>
  );
}
