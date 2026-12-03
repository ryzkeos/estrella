"use client";

import { useEffect, useState } from "react";
import { category_icon, Icon } from "@/components/common/icon";
import { LEVEL_LABELS } from "@/config/constants";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { format_money } from "@/shared/utils/formatters";
import { ancestors, type TreeIndex } from "@/shared/utils/tree_index";
import type { TreeNode } from "@/types";
import styles from "./tree_outline.module.css";

interface TreeOutlineProps {
  index: TreeIndex;
  selected_id: number;
  chosen?: number[];
  on_select: (id: number) => void;
}

export function TreeOutline({ index, selected_id, chosen = [], on_select }: TreeOutlineProps) {
  const [open, set_open] = useState<Set<number>>(() => new Set(ancestors(index, selected_id).map((item) => item.id)));

  useEffect(() => {
    set_open((current) => {
      const next = new Set(current);
      for (const item of ancestors(index, selected_id)) next.add(item.id);
      return next;
    });
  }, [index, selected_id]);

  function toggle(id: number) {
    set_open((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function render(node: TreeNode, depth: number) {
    const kids = index.children.get(node.id) ?? [];
    const expanded = open.has(node.id);
    const selected = node.id === selected_id;
    return (
      <li key={node.id} role="treeitem" aria-level={depth + 1} aria-expanded={kids.length ? expanded : undefined} aria-selected={selected}>
        <div className={cx(styles.row, selected && styles.selected)} style={{ paddingLeft: `${depth * 0.875}rem` }}>
          {kids.length ? (
            <button type="button" className={styles.toggle} aria-label={format_text(expanded ? `Collapse ${node.name}` : `Expand ${node.name}`)} onClick={() => toggle(node.id)}>
              <span className={expanded ? styles.rotated : undefined}>
                <Icon name="chevron_right" size={16} />
              </span>
            </button>
          ) : (
            <span className={styles.spacer} />
          )}
          <button type="button" className={styles.main} aria-current={selected ? "true" : undefined} onClick={() => on_select(node.id)}>
            {node.level <= 2 ? <Icon name={category_icon(node.icon)} size={18} /> : null}
            <span className={styles.name} title={node.name}>
              {node.name}
            </span>
            <span className={styles.level}>{format_text(LEVEL_LABELS[node.level] ?? "")}</span>
            <span className={styles.meta}>{chosen.includes(node.id) ? <Icon name="check" size={16} /> : node.product ? format_money(node.product.price) : node.product_count}</span>
          </button>
        </div>
        {expanded && kids.length ? (
          <ul className={styles.group} role="group">
            {kids.map((child) => render(child, depth + 1))}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <ul className={styles.group} role="tree" aria-label="Frozen Food Tree">
      {index.root ? render(index.root, 0) : null}
    </ul>
  );
}
