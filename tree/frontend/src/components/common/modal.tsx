"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { IconButton } from "./icon_button";
import { Row } from "./row";
import styles from "./modal.module.css";

let open_count = 0;

function set_background_inert(active: boolean) {
  const root = document.getElementById("app_root");
  if (!root) return;
  if (active) root.setAttribute("inert", "");
  else root.removeAttribute("inert");
}

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

interface ModalProps {
  open: boolean;
  title: string;
  on_close: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "medium" | "large";
  busy?: boolean;
}

export function Modal({ open, title, on_close, children, footer, size = "medium", busy = false }: ModalProps) {
  const title_id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close_ref = useRef(on_close);
  const busy_ref = useRef(busy);
  close_ref.current = on_close;
  busy_ref.current = busy;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    open_count += 1;
    set_background_inert(true);
    const body_overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = panel.current?.querySelector<HTMLElement>("input, textarea, select");
    (first ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panel.current)?.focus();

    function on_key(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy_ref.current && !event.defaultPrevented) {
        event.stopPropagation();
        close_ref.current();
        return;
      }
      if (event.key !== "Tab" || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first_item = items[0] as HTMLElement;
      const last_item = items[items.length - 1] as HTMLElement;
      if (event.shiftKey && document.activeElement === first_item) {
        event.preventDefault();
        last_item.focus();
      } else if (!event.shiftKey && document.activeElement === last_item) {
        event.preventDefault();
        first_item.focus();
      }
    }
    document.addEventListener("keydown", on_key);
    return () => {
      document.removeEventListener("keydown", on_key);
      open_count -= 1;
      if (open_count <= 0) {
        open_count = 0;
        set_background_inert(false);
      }
      document.body.style.overflow = body_overflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) on_close();
      }}
    >
      <div ref={panel} className={cx(styles.panel, size === "large" && styles.large)} role="dialog" aria-modal="true" aria-labelledby={title_id} tabIndex={-1}>
        <div className={styles.header}>
          <h2 id={title_id} className={styles.title}>
            {format_text(title)}
          </h2>
          <IconButton icon="close" label="Close" onClick={on_close} disabled={busy} />
        </div>
        <div className={styles.body}>{children}</div>
        {footer ? (
          <div className={styles.footer}>
            <Row>{footer}</Row>
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
