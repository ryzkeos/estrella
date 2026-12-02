"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { format_text } from "@/shared/utils/format_text";
import { IconButton } from "./icon_button";
import { Row } from "./row";

let open_dialogs = 0;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function set_background_inert(active: boolean) {
  const root = document.getElementById("app_root");
  if (!root) return;
  if (active) root.setAttribute("inert", "");
  else root.removeAttribute("inert");
}

interface ModalProps { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }

export function Modal({ open, title, onClose, children, footer }: ModalProps) {
  const dialog_ref = useRef<HTMLDivElement>(null);
  const close_ref = useRef(onClose);
  close_ref.current = onClose;

  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement as HTMLElement | null;
    open_dialogs += 1;
    set_background_inert(true);
    const node = dialog_ref.current;
    node?.querySelector<HTMLElement>("input, select, textarea")?.focus() ?? node?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const on_key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (event.defaultPrevented) return;
        event.stopPropagation();
        close_ref.current();
        return;
      }
      if (event.key !== "Tab" || !node) return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", on_key);
    return () => {
      document.removeEventListener("keydown", on_key);
      open_dialogs -= 1;
      if (open_dialogs <= 0) { open_dialogs = 0; set_background_inert(false); }
      trigger?.focus();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="modal_backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={format_text(title)} ref={dialog_ref}>
        <div className="modal_head">
          <h2>{format_text(title)}</h2>
          <IconButton icon="close" label="Close" onClick={onClose} />
        </div>
        <div className="modal_body">{children}</div>
        {footer && <div className="modal_footer"><Row justify="between" fill>{footer}</Row></div>}
      </div>
    </div>,
    document.body,
  );
}
