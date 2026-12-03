"use client";

import { useEffect, useMemo, useRef } from "react";
import { category_icon, Icon } from "@/components/common/icon";
import { LEVEL_LABELS } from "@/config/constants";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { format_money } from "@/shared/utils/formatters";
import { ancestors, type TreeIndex } from "@/shared/utils/tree_index";
import type { TreeNode } from "@/types";
import styles from "./tree_diagram.module.css";

const W = 184;
const H = 46;
const GX = 56;
const GY = 10;
const HEAD = 36;

interface Placed {
  node: TreeNode;
  col: number;
  y: number;
}

interface TreeDiagramProps {
  index: TreeIndex;
  selected_id: number;
  chosen: number[];
  on_select: (id: number) => void;
}

export function TreeDiagram({ index, selected_id, chosen, on_select }: TreeDiagramProps) {
  const scroll = useRef<HTMLDivElement>(null);
  const keyboard = useRef(false);
  const path = useMemo(() => ancestors(index, selected_id), [index, selected_id]);

  const layout = useMemo(() => {
    const placed: Placed[] = [];
    const lookup = new Map<number, Placed>();
    const edges: { from: Placed; to: Placed; active: boolean }[] = [];
    if (!index.root) return { placed, edges, cols: 1, height: H };
    const root_placed: Placed = { node: index.root, col: 0, y: 0 };
    placed.push(root_placed);
    lookup.set(index.root.id, root_placed);
    for (let column = 1; column <= path.length && column <= 6; column++) {
      const parent = path[column - 1] as TreeNode;
      const kids = index.children.get(parent.id) ?? [];
      const parent_placed = lookup.get(parent.id);
      if (kids.length === 0 || !parent_placed) break;
      const block = kids.length * H + (kids.length - 1) * GY;
      const start = Math.max(0, parent_placed.y + H / 2 - block / 2);
      kids.forEach((kid, row) => {
        const item: Placed = { node: kid, col: column, y: start + row * (H + GY) };
        placed.push(item);
        lookup.set(kid.id, item);
        edges.push({ from: parent_placed, to: item, active: path[column]?.id === kid.id });
      });
    }
    const cols = Math.max(...placed.map((item) => item.col)) + 1;
    const height = Math.max(...placed.map((item) => item.y + H));
    return { placed, edges, cols, height };
  }, [index, path]);

  const width = layout.cols * W + (layout.cols - 1) * GX;
  const on_path = new Set(path.map((item) => item.id));

  useEffect(() => {
    scroll.current?.scrollTo({ left: scroll.current.scrollWidth, behavior: "smooth" });
    if (keyboard.current) {
      keyboard.current = false;
      scroll.current?.querySelector<HTMLElement>(`[data-node="${selected_id}"]`)?.focus({ preventScroll: true });
    }
  }, [selected_id, layout.cols]);

  function on_key(event: React.KeyboardEvent) {
    const target = event.target as HTMLElement;
    const id = Number(target.dataset.node);
    const node = index.by_id.get(id);
    if (!node) return;
    const siblings = node.parent_id === null ? [] : (index.children.get(node.parent_id) ?? []);
    const position = siblings.findIndex((item) => item.id === id);
    let next: number | undefined;
    if (event.key === "ArrowRight") next = (index.children.get(id) ?? [])[0]?.id;
    else if (event.key === "ArrowLeft") next = node.parent_id ?? undefined;
    else if (event.key === "ArrowDown") next = siblings[position + 1]?.id;
    else if (event.key === "ArrowUp") next = siblings[position - 1]?.id;
    else return;
    event.preventDefault();
    if (next !== undefined) {
      keyboard.current = true;
      on_select(next);
    }
  }

  return (
    <div className={styles.scroll} ref={scroll}>
      <div className={styles.canvas} style={{ width, height: HEAD + layout.height }} role="group" aria-label="Pathway Diagram" onKeyDown={on_key}>
        <svg className={styles.edges} width={width} height={HEAD + layout.height} aria-hidden="true">
          {layout.edges.map((edge) => {
            const x1 = edge.from.col * (W + GX) + W;
            const y1 = HEAD + edge.from.y + H / 2;
            const x2 = edge.to.col * (W + GX);
            const y2 = HEAD + edge.to.y + H / 2;
            const mid = (x1 + x2) / 2;
            return <path key={`${edge.from.node.id}_${edge.to.node.id}`} className={cx(styles.edge, edge.active && styles.edge_active)} d={`M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`} />;
          })}
        </svg>
        {Array.from({ length: layout.cols }, (_, column) => (
          <span key={column} className={styles.head} style={{ left: column * (W + GX) }}>
            {format_text(LEVEL_LABELS[column + 1] ?? "")}
          </span>
        ))}
        {layout.placed.map(({ node, col, y }) => {
          const label = LEVEL_LABELS[node.level] ?? "";
          const is_selected = node.id === selected_id;
          return (
            <button
              key={node.id}
              type="button"
              data-node={node.id}
              className={cx(styles.node, on_path.has(node.id) && styles.on_path, is_selected && styles.selected)}
              style={{ left: col * (W + GX), top: HEAD + y, width: W, height: H }}
              aria-current={is_selected ? "true" : undefined}
              aria-label={format_text(`${label}: ${node.name}${node.product ? `, ${format_money(node.product.price)}` : `, ${node.product_count} products`}${chosen.includes(node.id) ? ", in summary" : ""}`)}
              onClick={() => on_select(node.id)}
            >
              {node.level === 2 ? (
                <span className={styles.icon}>
                  <Icon name={category_icon(node.icon)} size={18} />
                </span>
              ) : null}
              <span className={styles.name} title={node.name}>
                {node.name}
              </span>
              <span className={styles.meta}>
                {chosen.includes(node.id) ? <Icon name="check" size={16} /> : node.product ? format_money(node.product.price) : node.product_count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
