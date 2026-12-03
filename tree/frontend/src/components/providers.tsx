"use client";

import type { ReactNode } from "react";
import { ToastProvider } from "@/components/common/toast";
import { AuthProvider } from "@/state/auth_context";
import { SelectionProvider } from "@/state/selection_context";
import { ThemeProvider } from "@/state/theme_context";
import { TreeProvider } from "@/state/tree_context";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <TreeProvider>
            <SelectionProvider>{children}</SelectionProvider>
          </TreeProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
