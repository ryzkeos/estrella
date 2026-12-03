import type { ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";
import styles from "./section_head.module.css";

export function SectionHead({ title, note }: { title: string; note?: ReactNode }) {
  return (
    <div className={styles.section_head}>
      <h2 className={styles.title}>{format_text(title)}</h2>
      {note ? <span className={styles.note}>{note}</span> : null}
    </div>
  );
}
