"use client";

import { ErrorState } from "@/components/common/error_state";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: "1rem" }}>
      <ErrorState message="Something unexpected happened. Try again." on_retry={reset} />
    </div>
  );
}
