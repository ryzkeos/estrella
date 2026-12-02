"use client";
import { useEffect, useState } from "react";
import { IconButton } from "@/components/common/icon_button";

const THEME_KEY = "slot_stage_theme";

export function ThemeToggle() {
  const [theme, set_theme] = useState<"light" | "dark">("light");
  useEffect(() => {
    set_theme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch { /* storage blocked */ }
    set_theme(next);
  };
  return <IconButton icon={theme === "dark" ? "sun" : "moon"} label={theme === "dark" ? "Use Light Theme" : "Use Dark Theme"} onClick={toggle} />;
}
