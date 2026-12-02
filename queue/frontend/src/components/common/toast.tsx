import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

type ToastKind = "success" | "error" | "info";
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

const ToastContext = createContext<((message: string, kind?: ToastKind) => void) | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, set_items] = useState<ToastItem[]>([]);
  const next_id = useRef(1);

  const show = useCallback((message: string, kind: ToastKind = "success") => {
    const id = next_id.current++;
    set_items((current) => [...current.slice(-3), { id, kind, message }]);
    window.setTimeout(() => set_items((current) => current.filter((item) => item.id !== id)), kind === "error" ? 6000 : 3500);
  }, []);

  const value = useMemo(() => show, [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast_region">
        {items.map((item) => (
          <div key={item.id} className={`toast toast_${item.kind}`} role={item.kind === "error" ? "alert" : "status"}>
            <Icon name={item.kind === "error" ? "alert" : item.kind === "success" ? "check" : "info"} size={18} />
            <span>{format_text(item.message)}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function use_toast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("use_toast needs ToastProvider");
  return value;
}
