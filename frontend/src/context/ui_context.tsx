import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { ConfirmDialog } from '../components/confirm_dialog';
import { ToastHost } from '../components/toast_host';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirm_label?: string;
}

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (accepted: boolean) => void;
}

interface UiApi {
  notify: (message: string, kind?: ToastKind) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const TOAST_DURATION_MS = 4500;

const UiContext = createContext<UiApi | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, set_toasts] = useState<Toast[]>([]);
  const [pending, set_pending] = useState<PendingConfirm | null>(null);
  const next_id = useRef(1);

  const dismiss = useCallback((id: number) => {
    set_toasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, kind: ToastKind = 'info') => {
      const id = next_id.current++;
      set_toasts((current) => [...current, { id, message, kind }]);
      window.setTimeout(() => dismiss(id), TOAST_DURATION_MS);
    },
    [dismiss],
  );

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => set_pending({ options, resolve })),
    [],
  );

  const settle = (accepted: boolean) => {
    pending?.resolve(accepted);
    set_pending(null);
  };

  const value = useMemo(() => ({ notify, confirm }), [notify, confirm]);

  return (
    <UiContext.Provider value={value}>
      {children}
      <ToastHost toasts={toasts} on_dismiss={dismiss} />
      {pending && (
        <ConfirmDialog
          title={pending.options.title}
          message={pending.options.message}
          confirm_label={pending.options.confirm_label ?? 'Confirm'}
          on_cancel={() => settle(false)}
          on_confirm={() => settle(true)}
        />
      )}
    </UiContext.Provider>
  );
}

export function use_ui(): UiApi {
  const context = useContext(UiContext);
  if (!context) throw new Error('use_ui must be used inside UiProvider');
  return context;
}
