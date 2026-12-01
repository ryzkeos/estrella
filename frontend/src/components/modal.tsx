import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from './icons';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalProps {
  title: string;
  on_close: () => void;
  children: ReactNode;
}

export function Modal({ title, on_close, children }: ModalProps) {
  const dialog_ref = useRef<HTMLDivElement>(null);
  const title_id = useId();

  useEffect(() => {
    const previous_focus = document.activeElement as HTMLElement | null;
    const app_root = document.getElementById('root');
    const previous_overflow = document.body.style.overflow;
    app_root?.setAttribute('inert', '');
    document.body.style.overflow = 'hidden';
    const dialog = dialog_ref.current;
    const target =
      dialog?.querySelector<HTMLElement>('[data-autofocus]') ?? dialog?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    target?.focus();
    return () => {
      app_root?.removeAttribute('inert');
      document.body.style.overflow = previous_overflow;
      previous_focus?.focus();
    };
  }, []);

  const handle_key_down = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      on_close();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = Array.from(dialog_ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div className="modal_backdrop">
      <div
        ref={dialog_ref}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={title_id}
        onKeyDown={handle_key_down}
      >
        <div className="modal_head">
          <h2 id={title_id} className="modal_title">
            {title}
          </h2>
          <button type="button" className="icon_button" onClick={on_close} aria-label="Close dialog">
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
