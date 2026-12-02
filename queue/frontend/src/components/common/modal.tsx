import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { format_text } from "@/shared/utils/format_text";
import { IconButton } from "./icon_button";

let open_dialogs = 0;

function set_app_inert(inert: boolean) {
  const root = document.getElementById("__next");
  if (!root) return;
  if (inert) root.setAttribute("inert", "");
  else root.removeAttribute("inert");
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

export function Modal({ open, title, onClose, children, footer, wide = false }: ModalProps) {
  const title_id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close_ref = useRef(onClose);
  close_ref.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const trigger = document.activeElement as HTMLElement | null;
    open_dialogs += 1;
    set_app_inert(true);
    const focusables = panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    (focusables?.[1] ?? focusables?.[0] ?? panel.current)?.focus();

    function on_key(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (event.defaultPrevented) return;
        event.stopPropagation();
        close_ref.current();
        return;
      }
      if (event.key !== "Tab" || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0] as HTMLElement;
      const last = items[items.length - 1] as HTMLElement;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", on_key);
    return () => {
      document.removeEventListener("keydown", on_key);
      open_dialogs -= 1;
      if (open_dialogs <= 0) {
        open_dialogs = 0;
        set_app_inert(false);
      }
      trigger?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="modal_backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={panel} className={["modal_panel", wide ? "modal_wide" : ""].join(" ")} role="dialog" aria-modal="true" aria-labelledby={title_id} tabIndex={-1}>
        <div className="modal_head">
          <h2 id={title_id}>{format_text(title)}</h2>
          <IconButton icon="x" label="Close" onClick={onClose} />
        </div>
        <div className="modal_body">{children}</div>
        {footer ? <div className="modal_footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
