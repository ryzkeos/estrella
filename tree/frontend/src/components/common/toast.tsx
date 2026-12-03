"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";
import { IconButton } from "./icon_button";
import styles from "./toast.module.css";

type Tone = "success" | "error" | "info";
interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
}

const ToastContext = createContext<{ notify: (message: string, tone?: Tone) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, set_items] = useState<ToastItem[]>([]);
  const [mounted, set_mounted] = useState(false);
  useEffect(() => set_mounted(true), []);

  const dismiss = useCallback((id: number) => set_items((current) => current.filter((item) => item.id !== id)), []);
  const notify = useCallback(
    (message: string, tone: Tone = "info") => {
      const id = Date.now() + Math.random();
      set_items((current) => [...current.slice(-2), { id, message, tone }]);
      setTimeout(() => dismiss(id), tone === "error" ? 7000 : 4500);
    },
    [dismiss],
  );
  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted
        ? createPortal(
            <div className={styles.region} aria-live="polite">
              {items.map((item) => (
                <div key={item.id} className={cx(styles.toast, styles[item.tone])} role={item.tone === "error" ? "alert" : "status"}>
                  <Icon name={item.tone === "success" ? "check" : item.tone === "error" ? "alert" : "info"} size={20} />
                  <span className={styles.text}>{format_text(item.message)}</span>
                  <IconButton compact icon="close" label="Dismiss" onClick={() => dismiss(item.id)} />
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function use_toast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("use_toast needs ToastProvider");
  return value;
}
