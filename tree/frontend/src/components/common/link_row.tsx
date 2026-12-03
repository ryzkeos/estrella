import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./link_row.module.css";

interface LinkRowProps {
  href: string;
  title: string;
  meta?: string;
  trailing?: ReactNode;
}

export function LinkRow({ href, title, meta, trailing }: LinkRowProps) {
  return (
    <Link href={href} className={styles.row}>
      <span className={styles.text}>
        <span className={styles.title} title={title}>
          {title}
        </span>
        {meta ? <span className={styles.meta}>{meta}</span> : null}
      </span>
      {trailing}
    </Link>
  );
}
