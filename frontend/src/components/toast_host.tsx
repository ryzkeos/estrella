import { createPortal } from 'react-dom';
import type { Toast, ToastKind } from '../context/ui_context';
import { CloseIcon } from './icons';
import { format_text } from '../lib/text_case';

const KIND_LABELS: Record<ToastKind, string> = {
  success: 'Done',
  error: 'Error',
  info: 'Notice',
};

interface ToastHostProps {
  toasts: Toast[];
  on_dismiss: (id: number) => void;
}

export function ToastHost({ toasts, on_dismiss }: ToastHostProps) {
  return createPortal(
    <div className="toast_host" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast_${toast.kind}`}>
          <span className="toast_kind">{KIND_LABELS[toast.kind]}</span>
          <span className="toast_message">{format_text(toast.message)}</span>
          <button type="button" className="icon_button icon_button_plain" onClick={() => on_dismiss(toast.id)} aria-label="Dismiss message">
            <CloseIcon />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
