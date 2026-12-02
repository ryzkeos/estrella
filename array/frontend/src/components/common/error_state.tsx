import { Button } from "./button";
import { Icon } from "./icon";

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state_frame" role="alert">
      <span className="state_badge state_badge_error"><Icon name="alert" size={32} /></span>
      <h2>Could Not Load Data</h2>
      <p className="state_body">{message}</p>
      {onRetry && <Button variant="primary" icon="search" onClick={onRetry}>Retry</Button>}
    </div>
  );
}
