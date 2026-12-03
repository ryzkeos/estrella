import { format_text } from "@/shared/utils/format_text";
import { Button } from "./button";
import { Modal } from "./modal";
import styles from "./confirm_dialog.module.css";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirm_label: string;
  danger?: boolean;
  loading?: boolean;
  on_confirm: () => void;
  on_cancel: () => void;
}

export function ConfirmDialog({ open, title, message, confirm_label, danger = false, loading = false, on_confirm, on_cancel }: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      on_close={on_cancel}
      busy={loading}
      footer={
        <>
          <Button onClick={on_cancel} disabled={loading}>
            Cancel
          </Button>
          <Button variant={danger ? "danger" : "primary"} loading={loading} onClick={on_confirm}>
            {confirm_label}
          </Button>
        </>
      }
    >
      <p className={styles.message}>{format_text(message)}</p>
    </Modal>
  );
}
