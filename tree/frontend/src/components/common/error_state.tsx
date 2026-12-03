import { Button } from "./button";
import { EmptyState } from "./empty_state";

export function ErrorState({ message, on_retry }: { message: string; on_retry?: () => void }) {
  return (
    <EmptyState
      tone="error"
      icon="alert"
      title="Could Not Load This"
      body={message}
      action={on_retry ? <Button icon="refresh" onClick={on_retry}>Retry</Button> : undefined}
    />
  );
}
