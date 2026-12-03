import type { CSSProperties } from "react";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import styles from "./tree_preview.module.css";

const STEPS: { kind: string; name: string }[] = [
  { kind: "All Frozen Foods", name: "All Frozen Foods" },
  { kind: "Category", name: "Seafood" },
  { kind: "Subcategory", name: "Fish" },
  { kind: "Product Type", name: "Fish Fillets" },
  { kind: "Brand", name: "Northern Catch" },
  { kind: "Variant", name: "Salmon" },
  { kind: "Pack Size", name: "300 g" },
];

export function TreePreview() {
  return (
    <ol className={cx("plain_list", styles.levels)} aria-label="Example Of The Seven Tree Levels">
      {STEPS.map((step, index) => (
        <li key={step.kind} className={cx(styles.level, index === STEPS.length - 1 && styles.last)} style={{ "--depth": index } as CSSProperties}>
          <span className={styles.dot} aria-hidden="true" />
          <span className={styles.text}>
            <span className={styles.name}>{step.name}</span>
            <span className={styles.kind}>{format_text(step.kind)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
