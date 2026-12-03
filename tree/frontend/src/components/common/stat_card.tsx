import { format_text } from "@/shared/utils/format_text";
import { Icon, type IconName } from "./icon";
import styles from "./stat_card.module.css";

export function StatCard({ label, value, icon }: { label: string; value: string; icon: IconName }) {
  return (
    <div className={styles.stat}>
      <span className={styles.icon}>
        <Icon name={icon} size={22} />
      </span>
      <span className={styles.body}>
        <span className={styles.value}>{value}</span>
        <span className={styles.label}>{format_text(label)}</span>
      </span>
    </div>
  );
}
