import type { ReactNode } from "react";

export function TableWrapper({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table_wrapper" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
