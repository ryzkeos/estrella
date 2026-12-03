"use client";

import { useRef, type KeyboardEvent } from "react";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { ResponsiveLabel } from "./responsive_label";
import { Row } from "./row";
import styles from "./tabs.module.css";

interface TabsProps {
  label: string;
  items: { id: string; label: string; short?: string }[];
  value: string;
  on_change: (id: string) => void;
}

export function Tabs({ label, items, value, on_change }: TabsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function on_key(event: KeyboardEvent, index: number) {
    const last = items.length - 1;
    let next = index;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else return;
    event.preventDefault();
    on_change((items[next] as { id: string }).id);
    refs.current[next]?.focus();
  }

  return (
    <div className={styles.tabs}>
      <Row role="tablist" aria-label={format_text(label)}>
      {items.map((item, index) => (
        <button
          key={item.id}
          ref={(element) => {
            refs.current[index] = element;
          }}
          type="button"
          role="tab"
          id={`tab_${item.id}`}
          aria-selected={item.id === value}
          aria-controls={`panel_${item.id}`}
          tabIndex={item.id === value ? 0 : -1}
          className={cx(styles.tab, item.id === value && styles.selected)}
          onClick={() => on_change(item.id)}
          onKeyDown={(event) => on_key(event, index)}
        >
          {item.short ? <ResponsiveLabel long={item.label} short={item.short} /> : format_text(item.label)}
        </button>
      ))}
      </Row>
    </div>
  );
}
