import { format_text } from "@/shared/utils/format_text";
import { Icon, type IconName } from "./icon";
import styles from "./fact_tile.module.css";

export function FactTile({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className={styles.tile}>
      <span className={styles.icon}>
        <Icon name={icon} size={18} />
      </span>
      <span className={styles.body}>
        <span className={styles.label}>{format_text(label)}</span>
        <span className={styles.value} title={value}>
          {value}
        </span>
      </span>
    </div>
  );
}
