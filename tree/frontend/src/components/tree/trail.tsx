import { Fragment } from "react";
import { Icon } from "@/components/common/icon";
import { cx } from "@/shared/utils/cx";
import type { TreeNode } from "@/types";
import styles from "./trail.module.css";

export function Trail({ items, on_select }: { items: TreeNode[]; on_select: (id: number) => void }) {
  return (
    <nav className={styles.trail} aria-label="Pathway">
      {items.map((item, index) => {
        const last = index === items.length - 1;
        return (
          <Fragment key={item.id}>
            {index > 0 ? <Icon name="chevron_right" size={14} /> : null}
            <button type="button" className={cx(styles.item, last && styles.current)} title={item.name} disabled={last} aria-current={last ? "page" : undefined} onClick={() => on_select(item.id)}>
              {item.name}
            </button>
          </Fragment>
        );
      })}
    </nav>
  );
}
