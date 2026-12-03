import { LEVEL_LABELS, MAX_LEVEL } from "@/config/constants";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { Row } from "@/components/common/row";
import styles from "./level_steps.module.css";

export function LevelSteps({ level }: { level: number }) {
  return (
    <Row className={cx("plain_list", styles.steps)} aria-label={`Level ${level} of ${MAX_LEVEL}`} role="list">
      {Array.from({ length: MAX_LEVEL }, (_, index) => index + 1).map((step) => (
        <div key={step} role="listitem" className={cx(styles.step, step <= level && styles.reached)} aria-current={step === level ? "step" : undefined}>
          <span className={styles.number}>{step}</span>
          <span className={styles.label}>{format_text(LEVEL_LABELS[step] ?? "")}</span>
        </div>
      ))}
    </Row>
  );
}
