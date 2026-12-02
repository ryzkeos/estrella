import type { ReactNode } from "react";
import { Row } from "./row";
import { format_text } from "@/shared/utils/format_text";

export function PageHead({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="page_head">
      <div className="page_head_text">
        <h1>{format_text(title)}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <Row justify="between" fill className="page_head_actions">{actions}</Row>}
    </div>
  );
}
