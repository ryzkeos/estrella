import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, set_items] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: number) => set_items(list => list.filter(item => item.id !== id)), []);

  const push = useCallback(
    (kind: ToastKind, message: string) => {
      counter.current += 1;
      const id = counter.current;
      set_items(list => [...list.slice(-3), { id, kind, message }]);
      window.setTimeout(() => dismiss(id), kind === 'error' ? 7000 : 4000);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({ success: message => push('success', message), error: message => push('error', message), info: message => push('info', message) }),
    [push],
  );

  const icons = { success: <CheckCircle2 size={18} aria-hidden="true" />, error: <XCircle size={18} aria-hidden="true" />, info: <Info size={18} aria-hidden="true" /> };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" role="region" aria-label="Notifications" aria-live="polite">
        {items.map(item => (
          <div key={item.id} className={`toast toast-${item.kind}`} role={item.kind === 'error' ? 'alert' : 'status'}>
            {icons[item.kind]}
            <span className="toast-message">{item.message}</span>
            <button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss Notification">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function use_toast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('use_toast must be used inside ToastProvider');
  return context;
}
