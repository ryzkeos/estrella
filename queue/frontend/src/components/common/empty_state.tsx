import type { ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon, type IconName } from "./icon";

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
}

export function EmptyState({ icon = "info", title, body, action }: EmptyStateProps) {
  return (
    <div className="state_box">
      <span className="state_badge"><Icon name={icon} size={32} /></span>
      <h2>{format_text(title)}</h2>
      {body ? <p className="muted">{format_text(body)}</p> : null}
      {action ? <div className="state_action">{action}</div> : null}
    </div>
  );
}
