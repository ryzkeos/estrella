import type { ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";

export function PageHead({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="page_head">
      <div className="page_head_text">
        <h1>{format_text(title)}</h1>
        {subtitle ? <p className="muted">{format_text(subtitle)}</p> : null}
      </div>
      {actions ? <div className="page_head_actions">{actions}</div> : null}
    </div>
  );
}
