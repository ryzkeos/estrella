import { format_text } from "@/shared/utils/format_text";
import styles from "./responsive_label.module.css";

export function ResponsiveLabel({ long, short }: { long: string; short: string }) {
  return (
    <>
      <span className={styles.long}>{format_text(long)}</span>
      <span className={styles.short}>{format_text(short)}</span>
    </>
  );
}
