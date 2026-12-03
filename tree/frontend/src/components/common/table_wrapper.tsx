import type { ReactNode } from "react";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { Row } from "./row";
import styles from "./table_wrapper.module.css";

export function TableWrapper({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.wrapper} role="region" aria-label={format_text(label)} tabIndex={0}>
      {children}
    </div>
  );
}

type Align = "left" | "center";

export function Th({ align = "left", children }: { align?: Align; children: string }) {
  return (
    <th scope="col" data-align={align}>
      {format_text(children)}
    </th>
  );
}

interface TdProps {
  align?: Align;
  truncate?: boolean;
  title?: string;
  children: ReactNode;
}

export function Td({ align = "left", truncate = false, title, children }: TdProps) {
  const auto_title = title ?? (typeof children === "string" ? children : undefined);
  return (
    <td data-align={align}>
      <span className={cx(styles.cell, truncate && styles.truncate)} title={truncate ? auto_title : undefined}>
        {children}
      </span>
    </td>
  );
}

export function RowActions({ children }: { children: ReactNode }) {
  return <Row>{children}</Row>;
}

export function Cols({ widths }: { widths: string[] }) {
  return (
    <colgroup>
      {widths.map((width, index) => (
        <col key={index} style={width === "auto" ? undefined : { width }} />
      ))}
    </colgroup>
  );
}
