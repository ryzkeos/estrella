import type { HTMLAttributes, ReactNode } from "react";

export type RowJustify = "start" | "center" | "end" | "between" | "around" | "evenly";

interface RowProps extends HTMLAttributes<HTMLDivElement> {
  justify?: RowJustify;
  wrap?: boolean;
  fill?: boolean;
  children: ReactNode;
}

export function Row({ justify = "between", wrap = false, fill = false, className, children, ...rest }: RowProps) {
  const classes = ["row", `row_${justify}`, wrap ? "row_wrap" : "", fill ? "row_fill" : "", className ?? ""].filter(Boolean).join(" ");
  return (
    <div {...rest} className={classes}>
      {children}
    </div>
  );
}
