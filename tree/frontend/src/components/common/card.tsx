import type { ReactNode } from "react";
import { cx } from "@/shared/utils/cx";
import styles from "./card.module.css";

export function Card({ children, flush = false, className }: { children: ReactNode; flush?: boolean; className?: string }) {
  return <div className={cx(styles.card, flush && styles.flush, className)}>{children}</div>;
}
