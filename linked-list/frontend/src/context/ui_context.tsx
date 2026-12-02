import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, IconButton } from '../components/button';
import { Icon } from '../components/icons';
import { Modal } from '../components/modal';

type ToastKind = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirm_label?: string;
  danger?: boolean;
}

interface UiValue {
  notify: (kind: ToastKind, message: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const UiContext = createContext<UiValue | null>(null);

const toast_icon = { success: 'check', error: 'alert', info: 'info' } as const;
const toast_label = { success: 'Success', error: 'Error', info: 'Notice' } as const;

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), toast.kind === 'error' ? 7000 : 4000);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div className={`toast toast_${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
      <Icon name={toast_icon[toast.kind]} size={20} />
      <p className="toast_text">
        <strong>{toast_label[toast.kind]}</strong>
        <span>{toast.message}</span>
      </p>
      <IconButton icon="close" label="Dismiss" size={16} onClick={() => onDismiss(toast.id)} />
    </div>
  );
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, set_toasts] = useState<Toast[]>([]);
  const [pending, set_pending] = useState<(ConfirmOptions & { resolve: (value: boolean) => void }) | null>(null);
  const next_id = useRef(1);

  const dismiss = useCallback((id: number) => set_toasts((list) => list.filter((toast) => toast.id !== id)), []);

  const notify = useCallback((kind: ToastKind, message: string) => {
    const id = next_id.current++;
    set_toasts((list) => [...list.slice(-3), { id, kind, message }]);
  }, []);

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => set_pending({ ...options, resolve })),
    [],
  );

  const settle = (value: boolean) => {
    pending?.resolve(value);
    set_pending(null);
  };

  const value = useMemo(() => ({ notify, confirm }), [notify, confirm]);

  return (
    <UiContext.Provider value={value}>
      {children}
      <div className="toast_host" aria-live="polite">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
      {pending ? (
        <Modal
          title={pending.title}
          size="small"
          onClose={() => settle(false)}
          footer={
            <>
              <Button data-autofocus onClick={() => settle(false)}>
                Cancel
              </Button>
              <Button variant={pending.danger ? 'danger' : 'primary'} onClick={() => settle(true)}>
                {pending.confirm_label ?? 'Confirm'}
              </Button>
            </>
          }
        >
          <p className="modal_text">{pending.message}</p>
        </Modal>
      ) : null}
    </UiContext.Provider>
  );
}

export function use_ui(): UiValue {
  const value = useContext(UiContext);
  if (!value) throw new Error('use_ui needs a UiProvider');
  return value;
}
