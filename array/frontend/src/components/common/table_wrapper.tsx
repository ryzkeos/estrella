import type { ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";

export function TableWrapper({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table_wrapper" role="region" aria-label={format_text(label)} tabIndex={0}>
      {children}
    </div>
  );
}
