import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  on_close: () => void;
  children: ReactNode;
  wide?: boolean;
  actions?: ReactNode;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ title, on_close, children, wide, actions }: ModalProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const previous = useRef<Element | null>(null);

  useEffect(() => {
    previous.current = document.activeElement;
    const node = dialog.current;
    const first = node?.querySelector<HTMLElement>('[data-autofocus], input, select, textarea') ?? node?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      if (previous.current instanceof HTMLElement) previous.current.focus();
    };
  }, []);

  const on_key = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      on_close();
      return;
    }
    if (event.key !== 'Tab' || !dialog.current) return;
    const items = [...dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && on_close()}>
      <div ref={dialog} className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onKeyDown={on_key}>
        <div className="modal-head">
          <h2 className="modal-title">{title}</h2>
          <button type="button" className="icon-btn modal-close" onClick={on_close} aria-label="Close Dialog">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-content">{children}</div>
        {actions && <div className="modal-actions">{actions}</div>}
      </div>
    </div>
  );
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirm_label?: string;
  danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<ConfirmFn | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, set_state] = useState<(ConfirmOptions & { resolve: (value: boolean) => void }) | null>(null);

  const confirm = useCallback<ConfirmFn>(options => new Promise(resolve => set_state({ ...options, resolve })), []);
  const settle = (value: boolean) => {
    state?.resolve(value);
    set_state(null);
  };
  const api = useMemo(() => confirm, [confirm]);

  return (
    <ConfirmContext.Provider value={api}>
      {children}
      {state && (
        <Modal
          title={state.title}
          on_close={() => settle(false)}
          actions={
            <>
              <button type="button" className="btn btn-outline" onClick={() => settle(false)}>
                Cancel
              </button>
              <button type="button" data-autofocus className={`btn ${state.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => settle(true)}>
                {state.confirm_label ?? 'Confirm'}
              </button>
            </>
          }
        >
          <p className="modal-body">{state.message}</p>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export function use_confirm() {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('use_confirm must be used inside ConfirmProvider');
  return context;
}
