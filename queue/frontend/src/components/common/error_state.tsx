import { Button } from "./button";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state_box" role="alert">
      <span className="state_badge state_badge_error"><Icon name="alert" size={32} /></span>
      <h2>Something Went Wrong</h2>
      <p className="muted">{format_text(message)}</p>
      {onRetry ? <div className="state_action"><Button variant="primary" icon="refresh" onClick={onRetry}>Retry</Button></div> : null}
    </div>
  );
}
