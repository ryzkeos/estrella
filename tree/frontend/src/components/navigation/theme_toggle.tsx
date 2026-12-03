"use client";

import { IconButton } from "@/components/common/icon_button";
import { use_theme } from "@/state/theme_context";

export function ThemeToggle() {
  const { theme, toggle } = use_theme();
  return <IconButton icon={theme === "dark" ? "sun" : "moon"} label={theme === "dark" ? "Switch To Light Theme" : "Switch To Dark Theme"} onClick={toggle} />;
}
