import { Button } from "@/components/common/button";
import { Modal } from "@/components/common/modal";
import styles from "./password_help_dialog.module.css";

export function PasswordHelpDialog({ open, on_close }: { open: boolean; on_close: () => void }) {
  return (
    <Modal open={open} title="Password Help" on_close={on_close} footer={<Button variant="primary" onClick={on_close}>Got It</Button>}>
      <ul className={styles.list}>
        <li>Use at least 8 characters.</li>
        <li>Include at least 1 letter.</li>
        <li>Include at least 1 number.</li>
        <li>Use up to 72 characters.</li>
        <li>Avoid passwords you use on other sites.</li>
      </ul>
    </Modal>
  );
}
