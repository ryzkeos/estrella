import { Modal } from './modal';
import { format_text } from '../lib/text_case';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirm_label: string;
  on_cancel: () => void;
  on_confirm: () => void;
}

export function ConfirmDialog({ title, message, confirm_label, on_cancel, on_confirm }: ConfirmDialogProps) {
  return (
    <Modal title={title} on_close={on_cancel}>
      <p className="modal_text">{format_text(message)}</p>
      <div className="modal_footer">
        <button type="button" className="button" onClick={on_cancel} data-autofocus>
          Cancel
        </button>
        <button type="button" className="button button_danger" onClick={on_confirm}>
          {confirm_label}
        </button>
      </div>
    </Modal>
  );
}
