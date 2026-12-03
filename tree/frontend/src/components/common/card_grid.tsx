import type { CSSProperties, ReactNode } from "react";
import styles from "./card_grid.module.css";

export function CardGrid({ children, cols = 2 }: { children: ReactNode; cols?: number }) {
  return (
    <div className={styles.grid} data-cols={cols} style={{ "--cols": cols } as CSSProperties}>
      {children}
    </div>
  );
}
