import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

interface PopoverProps {
  open: boolean;
  anchor: RefObject<HTMLElement | null>;
  label: string;
  onClose: () => void;
  children: ReactNode;
}

export function Popover({ open, anchor, label, onClose, children }: PopoverProps) {
  const panel = useRef<HTMLDivElement>(null);
  const [style, set_style] = useState<CSSProperties>({});

  useLayoutEffect(() => {
    if (!open) return undefined;
    function place() {
      const trigger = anchor.current;
      const box = panel.current;
      if (!trigger || !box) return;
      const rect = trigger.getBoundingClientRect();
      const height = box.offsetHeight;
      const width = Math.max(rect.width, box.offsetWidth);
      const below = rect.bottom + 8 + height <= window.innerHeight;
      const top = below ? rect.bottom + 8 : Math.max(rect.top - 8 - height, 8);
      const left = Math.min(Math.max(rect.left, 8), Math.max(window.innerWidth - width - 8, 8));
      set_style({ "--pop_top": `${top}px`, "--pop_left": `${left}px`, "--pop_min": `${rect.width}px` } as CSSProperties);
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, anchor]);

  useEffect(() => {
    if (!open) return undefined;
    function on_pointer(event: MouseEvent) {
      const target = event.target as Node;
      if (panel.current?.contains(target) || anchor.current?.contains(target)) return;
      onClose();
    }
    document.addEventListener("mousedown", on_pointer);
    return () => document.removeEventListener("mousedown", on_pointer);
  }, [open, anchor, onClose]);

  if (!open || typeof document === "undefined") return null;

  function on_key(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      anchor.current?.focus();
    }
  }

  return createPortal(
    <div ref={panel} className="popover" role="dialog" aria-label={label} style={style} onKeyDown={on_key}>
      {children}
    </div>,
    document.body,
  );
}
