"use client";

import { useId, useState } from "react";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { IconButton } from "./icon_button";
import styles from "./text_field.module.css";
import form_styles from "./search_field.module.css";

interface SearchFieldProps {
  label?: string;
  value: string;
  on_change: (value: string) => void;
  on_submit?: (value: string) => void;
}

export function SearchField({ label = "Search", value, on_change, on_submit }: SearchFieldProps) {
  const id = useId();
  const [focused, set_focused] = useState(false);
  return (
    <form
      role="search"
      className={form_styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        on_submit?.(value);
      }}
    >
      <div className={cx(styles.root)}>
        <div className={cx(styles.box, styles.has_trailing)}>
          <input
            id={id}
            type="search"
            className={styles.control}
            placeholder=" "
            value={value}
            autoComplete="off"
            onChange={(event) => on_change(event.target.value)}
            onFocus={() => set_focused(true)}
            onBlur={() => set_focused(false)}
            data-float={focused ? "true" : undefined}
          />
          <label className={styles.label} htmlFor={id}>
            {format_text(label)}
          </label>
          <span className={styles.trailing}>
            <IconButton compact type="submit" icon="search" label="Search" />
          </span>
        </div>
      </div>
    </form>
  );
}
