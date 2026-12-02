import { Button } from "./button";
import { Modal } from "./modal";
import { format_text } from "@/shared/utils/format_text";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  action_label: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ open, title, message, action_label, danger = false, loading = false, onConfirm, onClose }: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={loading} grow>Cancel</Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading} grow>{action_label}</Button>
        </>
      }
    >
      <p>{format_text(message)}</p>
    </Modal>
  );
}
