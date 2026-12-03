import type { ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Row } from "./row";
import styles from "./page_head.module.css";

interface PageHeadProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHead({ title, subtitle, actions }: PageHeadProps) {
  return (
    <div className={styles.page_head}>
      <div className={styles.titles}>
        <h1 className={styles.title}>{format_text(title)}</h1>
        {subtitle ? <p className={styles.subtitle}>{format_text(subtitle)}</p> : null}
      </div>
      {actions ? (
        <div className={styles.actions}>
          <Row>{actions}</Row>
        </div>
      ) : null}
    </div>
  );
}
