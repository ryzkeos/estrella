import type { CSSProperties, HTMLAttributes } from "react";
import { cx } from "@/shared/utils/cx";
import styles from "./row.module.css";

type Justify = "start" | "center" | "end" | "between" | "around" | "evenly";

interface RowProps extends HTMLAttributes<HTMLDivElement> {
  justify?: Justify;
  wrap?: boolean;
  cols?: number;
  basis?: string;
}

export function Row({ justify = "evenly", wrap = false, cols, basis, className, style, children, ...rest }: RowProps) {
  const variables = {
    ...(cols ? { "--row_cols": cols } : {}),
    ...(basis ? { "--row_basis": basis } : {}),
    ...style,
  } as CSSProperties;
  return (
    <div {...rest} style={variables} className={cx(styles.row, (wrap || !!cols) && styles.row_wrap, !!cols && styles.row_cols, styles[`row_${justify}`], className)}>
      {children}
    </div>
  );
}
