"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

type ToastKind = "success" | "error" | "info";
interface ToastItem { id: number; kind: ToastKind; message: string }
interface ToastApi { show: (kind: ToastKind, message: string) => void }

const ToastContext = createContext<ToastApi>({ show: () => undefined });
const TOAST_ICONS: Record<ToastKind, string> = { success: "check", error: "alert", info: "help" };
let next_id = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, set_items] = useState<ToastItem[]>([]);
  const [mounted, set_mounted] = useState(false);
  useEffect(() => set_mounted(true), []);
  const show = useCallback((kind: ToastKind, message: string) => {
    const id = next_id++;
    set_items((list) => [...list.slice(-3), { id, kind, message }]);
    setTimeout(() => set_items((list) => list.filter((item) => item.id !== id)), kind === "error" ? 6000 : 3500);
  }, []);
  const value = useMemo(() => ({ show }), [show]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted &&
        createPortal(
          <div className="toast_stack">
            {items.map((item) => (
              <div key={item.id} className={`toast toast_${item.kind}`} role={item.kind === "error" ? "alert" : "status"}>
                <Icon name={TOAST_ICONS[item.kind]} size={18} />
                <span>{format_text(item.message)}</span>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}

export function use_toast(): ToastApi {
  return useContext(ToastContext);
}
