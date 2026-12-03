import type { ReactNode } from "react";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { Icon, type IconName } from "./icon";
import styles from "./empty_state.module.css";

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
  tone?: "default" | "error";
}

export function EmptyState({ icon = "inbox", title, body, action, tone = "default" }: EmptyStateProps) {
  return (
    <div className={cx(styles.empty_state, tone === "error" && styles.error)}>
      <span className={styles.badge}>
        <Icon name={icon} size={32} />
      </span>
      <h2 className={styles.title}>{format_text(title)}</h2>
      {body ? <p className={styles.body}>{format_text(body)}</p> : null}
      {action}
    </div>
  );
}
