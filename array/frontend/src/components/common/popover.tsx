"use client";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

const GAP_PX = 8;
const FOCUSABLE = 'button:not([disabled]), select, input, [tabindex]:not([tabindex="-1"])';

interface PopoverProps { open: boolean; anchor: RefObject<HTMLElement | null>; label: string; onClose: () => void; children: ReactNode }

export function Popover({ open, anchor, label, onClose, children }: PopoverProps) {
  const panel = useRef<HTMLDivElement>(null);
  const close_ref = useRef(onClose);
  close_ref.current = onClose;
  const [style, set_style] = useState<CSSProperties>({});

  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const trigger = anchor.current;
      const box = panel.current;
      if (!trigger || !box) return;
      const rect = trigger.getBoundingClientRect();
      const height = box.offsetHeight;
      const width = Math.max(rect.width, box.offsetWidth);
      const below = rect.bottom + GAP_PX + height <= window.innerHeight;
      const top = below ? rect.bottom + GAP_PX : Math.max(rect.top - GAP_PX - height, GAP_PX);
      const left = Math.min(Math.max(rect.left, GAP_PX), Math.max(window.innerWidth - width - GAP_PX, GAP_PX));
      set_style({ "--pop_top": `${top}px`, "--pop_left": `${left}px`, "--pop_min": `${rect.width}px` } as CSSProperties);
    };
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
    const on_pointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panel.current?.contains(target) || anchor.current?.contains(target)) return;
      close_ref.current();
    };
    const on_key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close_ref.current();
        anchor.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !panel.current?.contains(document.activeElement)) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("mousedown", on_pointer);
    document.addEventListener("keydown", on_key, true);
    return () => {
      document.removeEventListener("mousedown", on_pointer);
      document.removeEventListener("keydown", on_key, true);
    };
  }, [open, anchor]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div ref={panel} className="popover" role="dialog" aria-label={label} style={style}>
      {children}
    </div>,
    document.body,
  );
}
