import type { ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

export function EmptyState({ icon = "inbox", title, body, action }: { icon?: string; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="state_frame">
      <span className="state_badge"><Icon name={icon} size={32} /></span>
      <h2>{format_text(title)}</h2>
      {body && <p className="state_body">{body}</p>}
      {action}
    </div>
  );
}
